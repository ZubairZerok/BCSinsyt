import React from 'react';
import { Compass, House } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function NotFound() {
  return (
    <Card tone="strong" pad="lg" className="mx-auto mt-6 max-w-md text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
        <Compass className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold">পেজটি খুঁজে পাওয়া যায়নি</h1>
      <p className="mt-2 text-[14px] text-ink-500">লিংকটি ভুল বা পুরোনো হতে পারে। হোম থেকে আবার শুরু করুন, অথবা <b>/</b> চেপে খুঁজুন।</p>
      <ButtonLink to="/" className="mt-5" icon={<House className="h-4 w-4" />}>
        হোমে যান
      </ButtonLink>
    </Card>
  );
}
