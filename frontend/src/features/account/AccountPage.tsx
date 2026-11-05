import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useChangePassword, useUpdateProfile } from '@/api/auth';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';
import { date } from '@/lib/format';
import { useMessages, type Messages } from '@/i18n';
import { toProblem } from '@/lib/http';

const profileSchema = (v: Messages['validation']) =>
  z.object({
    fullName: z.string().trim().min(2, v.required),
    phone: z
      .string()
      .trim()
      .regex(/^(\+?[0-9 ]{10,15})?$/, v.phone)
      .optional(),
  });

const passwordSchema = (v: Messages['validation']) =>
  z
    .object({
      currentPassword: z.string().min(1, v.required),
      newPassword: z.string().min(8, v.min8).regex(/[a-z]/, v.lowercase).regex(/[A-Z]/, v.uppercase).regex(/\d/, v.digit),
      confirm: z.string(),
    })
    .refine((x) => x.newPassword === x.confirm, { path: ['confirm'], message: v.passwordsMismatch });

export function AccountPage() {
  const user = useAuthStore((s) => s.user)!;
  const update = useUpdateProfile();
  const change = useChangePassword();
  const messages = useMessages();
  const t = messages.account;
  const profile = useForm<z.infer<ReturnType<typeof profileSchema>>>({
    resolver: zodResolver(profileSchema(messages.validation)),
    defaultValues: { fullName: user.fullName, phone: user.phone ?? '' },
  });
  const password = useForm<z.infer<ReturnType<typeof passwordSchema>>>({ resolver: zodResolver(passwordSchema(messages.validation)) });

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card className="p-6 md:p-8">
          <div className="flex items-center gap-4">
            <div className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-brass to-terra font-display text-3xl text-ink">
              {user.fullName.charAt(0)}
            </div>
            <div>
              <div className="font-display text-2xl">{user.fullName}</div>
              <div className="flex items-center gap-2 text-[13px] text-mute">
                {user.email} <Badge tone="brass">{messages.role[user.role]}</Badge>
              </div>
              <div className="text-[12px] text-mute">{t.memberSince(date(user.createdAt))}</div>
            </div>
          </div>
          <form
            className="mt-8 space-y-4"
            onSubmit={profile.handleSubmit(async (values) => {
              try {
                await update.mutateAsync(values);
                toast.success(t.updated);
              } catch (e) {
                toast.error(toProblem(e).detail);
              }
            })}
          >
            <Input label={t.fullName} error={profile.formState.errors.fullName?.message} {...profile.register('fullName')} />
            <Input label={t.mobile} error={profile.formState.errors.phone?.message} {...profile.register('phone')} />
            <Button type="submit" loading={update.isPending}>
              {t.save}
            </Button>
          </form>
        </Card>
        <Card className="p-6 md:p-8">
          <h2 className="font-display text-2xl">{t.passwordTitle}</h2>
          <p className="mt-1 text-sm text-mute">{t.passwordSubtitle}</p>
          <form
            className="mt-6 space-y-4"
            onSubmit={password.handleSubmit(async ({ currentPassword, newPassword }) => {
              try {
                await change.mutateAsync({ currentPassword, newPassword });
                password.reset();
                toast.success(t.changed);
              } catch (e) {
                toast.error(toProblem(e).detail);
              }
            })}
          >
            <Input
              type="password"
              label={t.currentPassword}
              autoComplete="current-password"
              error={password.formState.errors.currentPassword?.message}
              {...password.register('currentPassword')}
            />
            <Input
              type="password"
              label={t.newPassword}
              autoComplete="new-password"
              error={password.formState.errors.newPassword?.message}
              {...password.register('newPassword')}
            />
            <Input
              type="password"
              label={t.confirmPassword}
              autoComplete="new-password"
              error={password.formState.errors.confirm?.message}
              {...password.register('confirm')}
            />
            <Button type="submit" variant="outline" loading={change.isPending}>
              {t.updatePassword}
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
