import type { ReactNode } from 'react';

export function ProsePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="wrap max-w-3xl! space-y-5 pt-10 text-lg md:pt-16 [&_h2]:pt-4 [&_h2]:text-2xl [&_h2]:font-bold">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      {children}
    </div>
  );
}
