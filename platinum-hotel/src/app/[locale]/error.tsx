"use client";
export default function E({ reset }: { error: Error; reset: () => void }) { return <div className="mx-auto max-w-xl space-y-4 px-6 py-24 text-center"><h1 className="text-2xl font-medium">تعذّر عرض الصفحة<span lang="en" className="block text-lg">This page could not be shown</span></h1><button className="btn btn-main" onClick={reset}>إعادة المحاولة / Try again</button></div>; }
