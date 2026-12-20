"""Story / script generation: Ollama (real LLM) or a deterministic scaffold (no AI)."""
from ..engines import llm
from ..engines.registry import EngineUnavailable

BEATS = [("hook", "الافتتاحية الجذابة", "Hook"), ("setup", "تقديم الشخصيات والمكان", "Setup"), ("problem", "ظهور المشكلة", "Problem"),
         ("rising", "محاولات الحل", "Attempts"), ("climax", "ذروة الأحداث", "Climax"), ("resolution", "الحل", "Resolution"),
         ("lesson", "الدرس / القيمة", "Lesson"), ("outro", "الخاتمة ودعوة للمتابعة", "Outro")]

SYSTEM = ("You are a children's cartoon screenwriter. Reply with a single JSON object only. Keep content age-appropriate, "
          "kind, and free of violence or frightening material. Never imitate real people.")


# SAM KIDZ: Sami is the lead of the series, so every generated story features him in every scene.
LEAD = {"ar": "سامي", "en": "Sami"}
_LEAD_ALIASES = {"سامي", "sami"}


def _is_lead(name) -> bool:
    return isinstance(name, str) and name.strip().lower() in _LEAD_ALIASES


def with_lead(p: dict) -> dict:
    """Return params whose character list starts with the lead (Sami), without duplicates."""
    lead = LEAD["ar" if p.get("language", "ar") == "ar" else "en"]
    rest = {}
    for c in p.get("characters", []):
        if c and not _is_lead(c):
            rest.setdefault(_key(c), c)  # one entry per character, whatever language it was typed in
    return {**p, "characters": [lead] + list(rest.values())}


# SAM KIDZ series bible: default look of each cast member, used when the user's character record has no description.
SERIES_CAST = [
    {"en": "Sami", "ar": "سامي", "description": "cheerful Omani boy about 8, warm brown eyes, gentle confident smile, light-tan skin, "
     "deep maroon wrapped Omani turban (massar), white dishdasha with tassel (furakha) and small silver brooch, silver belt"},
    {"en": "Sarah", "ar": "سارة", "description": "girl about 6, big brown eyes, brown ponytail with pink tie, pink hoodie with heart, purple pants, purple backpack"},
    {"en": "Birro", "ar": "بيرو", "description": "round brown bear cub, blue cap with yellow emblem, blue backpack straps; deep, slow, gentle voice"},
    {"en": "Bony", "ar": "بوني", "description": "fluffy white rabbit, pink inner ears, big blue eyes, blue backpack with yellow badge"},
    {"en": "Safsoof", "ar": "صفصوف", "description": "tiny yellow chick, orange beak and feet, small blue scarf"},
    {"en": "Grandma", "ar": "الجدة", "description": "kind elderly Omani woman, colorful lihaf headscarf, long embroidered dress"},
]


def _key(name: str) -> str:
    """Canonical lowercase key for a cast name, so 'سامي', 'Sami' and 'sami' are the same character."""
    n = (name or "").strip().lower()
    for c in SERIES_CAST:
        if n in (c["en"].lower(), c["ar"]):
            return c["en"].lower()
    return n


def resolve_cast(names: list, records: list[dict]) -> list[dict]:
    """Attach each named character's look and voice. records: the user's characters as dicts with name, profile, voice, id.
    The user's own record wins; the series bible fills in a missing description."""
    by_key = {}
    for r in records:
        by_key.setdefault(_key(r.get("name", "")), r)
    bible = {c["en"].lower(): c for c in SERIES_CAST}
    cast = []
    for name in names:
        k = _key(name)
        r, b = by_key.get(k), bible.get(k)
        cast.append({"name": name, "character_id": r.get("id") if r else None,
                     "description": (r or {}).get("profile") or (b or {}).get("description", ""),
                     "voice": (r or {}).get("voice") or {}})
    return cast


def _cast_lines(cast: list[dict]) -> str:
    out = []
    for c in cast:
        v = c.get("voice") or {}
        voice = f"; voice: {v.get('voice')} ({v.get('engine')})" if v.get("voice") else ""
        out.append(f"- {c['name']}: {c.get('description') or 'no description'}{voice}")
    return "\n".join(out)


def _attach_cast(story: dict, cast: list[dict]) -> dict:
    """Give every scene the looks of its characters and every dialogue line its speaker's voice."""
    by_key = {_key(c["name"]): c for c in cast}
    for s in story["scenes"]:
        s["character_profiles"] = {n: by_key[_key(n)]["description"] for n in s.get("characters", []) if _key(n) in by_key and by_key[_key(n)]["description"]}
        for d in s.get("dialogue", []):
            c = by_key.get(_key(d.get("character", ""))) if isinstance(d, dict) else None
            if c:
                d["voice"], d["character_id"] = c["voice"], c["character_id"]
    story["cast"] = cast
    return story


def _pick_beats(n: int):
    if n >= len(BEATS):
        return BEATS + [BEATS[3]] * (n - len(BEATS))
    keep = [0, len(BEATS) - 1] + list(range(1, len(BEATS) - 1))
    idx = sorted(keep[:n])
    return [BEATS[i] for i in idx]


def template_story(p: dict) -> dict:
    lang = p.get("language", "ar")
    n = max(1, int(p.get("scenes", 6)))
    total = float(p.get("duration_minutes", 3)) * 60
    chars = [c for c in p.get("characters", []) if c] or [("الشخصية الرئيسية" if lang == "ar" else "Main character")]
    per = round(total / n, 1)
    scenes = []
    for i, (key, ar, en) in enumerate(_pick_beats(n)):
        scenes.append({"title": ar if lang == "ar" else en, "beat": key, "duration": per, "characters": chars[: max(1, min(len(chars), 2 + i % 2))],
                       "description": (f"{p.get('idea', '')}" if i == 0 else ""), "action": "", "dialogue": [], "subtitle": "", "needs_user_input": True})
    return {"title": (p.get("idea", "") or "")[:60], "language": lang, "synopsis": p.get("idea", ""), "moral": p.get("moral", ""),
            "scenes": scenes, "engine": "template",
            "notice": "Template scaffold: structure and timing only. Fill in descriptions and dialogue, or run Ollama for generated text."}


def llm_story(p: dict) -> dict:
    lang = "Arabic (Modern Standard, simple, child friendly)" if p.get("language", "ar") == "ar" else "English"
    chars = ", ".join(c for c in p.get("characters", []) if c) or "Sami"
    prompt = (f"Write a cartoon episode script in {lang}.\nIdea: {p.get('idea')}\nAge group: {p.get('age_group', '4-7')}\nGenre: {p.get('genre', 'adventure')}\n"
              f"Duration: {p.get('duration_minutes', 3)} minutes\nNumber of scenes: {p.get('scenes', 6)}\nCharacters: {chars}\n"
              f"Lead character: {p['characters'][0]} is the main hero of the series: he drives the story and appears in every scene.\n"
              f"Character looks and voices (keep them exactly, write lines that fit each voice):\n{_cast_lines(p.get('cast') or [])}\n"
              f"Comedy level (0-5): {p.get('comedy', 2)}\nEducational level (0-5): {p.get('education', 3)}\nMoral/value: {p.get('moral', '')}\n\n"
              'Return JSON: {"title": str, "synopsis": str, "moral": str, "scenes": [{"title": str, "duration": seconds(number), '
              '"characters": [str], "description": str (setting and visuals), "action": str (movement and facial expressions), '
              '"dialogue": [{"character": str, "line": str, "emotion": str}]}]}. Start with a catchy hook and end with a strong ending.')
    data = llm.parse_json(llm.generate(p.get("engine"), prompt, SYSTEM, as_json=True))
    if not isinstance(data.get("scenes"), list) or not data["scenes"]:
        raise EngineUnavailable("LLM returned no scenes")
    lead = p["characters"][0]
    for s in data["scenes"]:
        s.setdefault("dialogue", [])
        cs = s.get("characters") if isinstance(s.get("characters"), list) else []
        s["characters"] = [lead] + [c for c in cs if not _is_lead(c)]
        s["duration"] = float(s.get("duration") or 8)
        s["subtitle"] = " ".join(d.get("line", "") for d in s["dialogue"] if isinstance(d, dict))
    data.update({"language": p.get("language", "ar"), "engine": p.get("engine")})
    return data


def generate(p: dict) -> dict:
    p = with_lead(p)
    p.setdefault("cast", resolve_cast(p["characters"], p.pop("records", [])))
    story = llm_story(p) if p.get("engine") in ("ollama", "gateway") else template_story(p)
    return _attach_cast(story, p["cast"])


def youtube_meta(p: dict, chapters: list[tuple[str, str]]) -> dict:
    """p: title, synopsis, language, keywords[]. chapters: [(timestamp,title)] from real scene durations."""
    lang, title, syn = p.get("language", "ar"), p.get("title", ""), p.get("synopsis", "")
    kws = [k.strip() for k in p.get("keywords", []) if k.strip()]
    if p.get("engine") in ("ollama", "gateway"):
        prompt = (f"YouTube metadata for a kids' cartoon video. Language: {'Arabic' if lang == 'ar' else 'English'}. Title idea: {title}. Synopsis: {syn}. "
                  'Return JSON {"titles":[3 catchy titles under 70 chars], "description": str, "tags":[up to 15 strings], "hashtags":[up to 5 starting with #]}.')
        d = llm.parse_json(llm.generate(p.get("engine"), prompt, SYSTEM, as_json=True))
        d["engine"] = p.get("engine")
    else:
        tags = list(dict.fromkeys(kws + [w for w in title.split() if len(w) > 2]))[:15]
        suffix = ("رسوم متحركة للأطفال" if lang == "ar" else "Kids Cartoon")
        d = {"titles": [title[:70], f"{title} | {suffix}"[:70]], "description": syn, "tags": tags,
             "hashtags": ["#" + t.replace(" ", "_") for t in tags[:5]], "engine": "template"}
    if chapters:
        head = "الفصول:" if lang == "ar" else "Chapters:"
        d["description"] = (d.get("description", "") + f"\n\n{head}\n" + "\n".join(f"{t} {n}" for t, n in chapters)).strip()
    d["made_for_kids_reminder"] = ("حدّد 'مخصص للأطفال' عند الرفع إذا كان المحتوى موجهاً للأطفال." if lang == "ar"
                                   else "Mark the video as 'Made for kids' on upload if it targets children.")
    return d
