import { toast } from 'sonner';

export const shareUrl = (slug: string) => `${window.location.origin}/f/${slug}`;

export function copyLink(slug: string) {
  const url = shareUrl(slug);
  if (!navigator.clipboard) {
    toast.message('The link is', { description: url });
    return;
  }
  navigator.clipboard.writeText(url).then(
    () => toast.success('Link copied', { description: url }),
    () => toast.message('The link is', { description: url }),
  );
}
