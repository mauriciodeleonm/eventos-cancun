import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { Event } from '@/features/events/schema';

export function ShareEventButton({ event }: { event: Pick<Event, 'id' | 'name'> }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = `${window.location.origin}/eventos/${event.id}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: event.name, url });
      } catch {
        // The person cancelled the native share sheet — nothing to do.
      }
      return;
    }

    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="-mr-1 inline-flex h-11 w-fit cursor-pointer items-center gap-1.5 rounded-md pr-1 pl-2 text-sm font-medium text-primary hover:bg-primary/10"
    >
      {copied ? <Check size={18} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Link copiado' : 'Compartir'}</span>
    </button>
  );
}
