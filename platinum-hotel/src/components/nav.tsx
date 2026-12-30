"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
export type NavGroup = { title: string; items: { href: string; name: string; n?: number }[] };
function List({ groups }: { groups: NavGroup[] }) { const p = usePathname(); return <nav className="space-y-5 px-3 pb-8">{groups.map((g) => <div key={g.title}><div className="px-3 pb-1 text-xs text-plat-300">{g.title}</div>{g.items.map((i) => { const on = i.href === "/admin" ? p === i.href : p === i.href || p.startsWith(i.href + "/"); return <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={`flex items-center justify-between rounded-md px-3 py-2 text-sm ${on ? "bg-white/12 font-medium text-white" : "text-plat-200 hover:bg-white/6 hover:text-white"}`}>{i.name}{!!i.n && <span className="num rounded bg-gilt px-1.5 text-xs font-medium text-ink">{i.n}</span>}</Link>; })}</div>)}</nav>; }
export function Side({ groups, brand }: { groups: NavGroup[]; brand: string }) { return <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto bg-onyx lg:block"><Brand t={brand} /><List groups={groups} /></aside>; }
const Brand = ({ t }: { t: string }) => <div className="flex items-center gap-3 px-6 py-5 text-white"><img src="/brand/funun-mark.png" alt="" width={56} height={43} className="shrink-0 rounded" /><span className="font-display text-[15px]">{t}</span></div>;
export function MobileNav({ groups, brand, open: o, close }: { groups: NavGroup[]; brand: string; open: string; close: string }) {
  const [open, set] = useState(false), p = usePathname(); useEffect(() => set(false), [p]);
  return <Dialog.Root open={open} onOpenChange={set}><Dialog.Trigger aria-label={o} className="-ms-2 rounded p-2 lg:hidden"><Menu className="size-5" /></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-40 bg-ink/50" /><Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 start-0 z-50 w-72 overflow-y-auto bg-onyx"><Dialog.Title className="sr-only">{brand}</Dialog.Title><div className="flex items-center justify-between pe-3"><Brand t={brand} /><Dialog.Close aria-label={close} className="p-2 text-white"><X className="size-5" /></Dialog.Close></div><List groups={groups} /></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
