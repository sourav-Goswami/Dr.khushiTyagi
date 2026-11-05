import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useChangeUserStatus, useCreateManager, useUsers } from '@/api/admin';
import { useAuthStore } from '@/stores/authStore';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Field';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyRow, Table, Td, Th, Tr } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import { date, relativeTime, titleCase } from '@/lib/format';
import { errorMessage, toProblem } from '@/lib/http';
import type { Role } from '@/types/api';

const managerSchema = z.object({
  fullName: z.string().trim().min(2, 'Required'),
  email: z.email('Enter a valid email'),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9 ]{10,15})?$/, 'Enter a valid phone')
    .optional(),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/[a-z]/, 'Add a lowercase letter')
    .regex(/[A-Z]/, 'Add an uppercase letter')
    .regex(/\d/, 'Add a number'),
});

export function UsersPage() {
  const me = useAuthStore((s) => s.user)!;
  const [role, setRole] = useState<Role | 'ALL'>('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const { data } = useUsers({ role: role === 'ALL' ? undefined : role, q: q || undefined, page });
  const changeStatus = useChangeUserStatus();

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Everyone on the platform"
        subtitle="Investors sign up themselves. Managers are created here, and only admins can disable an account."
        actions={
          <Button icon={<UserPlus className="size-4" />} onClick={() => setCreating(true)}>
            Add manager
          </Button>
        }
      />
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <Tabs
          value={role}
          onChange={(r) => {
            setRole(r);
            setPage(0);
          }}
          layoutId="role-tabs"
          items={[
            { value: 'ALL', label: 'All' },
            { value: 'INVESTOR', label: 'Investors' },
            { value: 'MANAGER', label: 'Managers' },
            { value: 'ADMIN', label: 'Admins' },
          ]}
        />
        <div className="relative">
          <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Search name or email"
            className="h-11 w-full rounded-full border border-ink/10 bg-paper pr-4 pl-10 text-sm outline-none focus:border-brass md:w-72"
          />
        </div>
      </div>
      <Table className="mt-8" minWidth={860}>
        <thead>
          <tr>
            <Th>Person</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Joined</Th>
            <Th>Last sign in</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {data?.content.map((u) => (
            <Tr key={u.id}>
              <Td>
                <div className="flex items-center gap-3">
                  <div className="grid size-9 place-items-center rounded-full bg-sand font-medium">{u.fullName.charAt(0)}</div>
                  <div>
                    <div className="font-medium">{u.fullName}</div>
                    <div className="text-[12px] text-mute">{u.email}</div>
                  </div>
                </div>
              </Td>
              <Td>
                <Badge tone={u.role === 'ADMIN' ? 'ink' : u.role === 'MANAGER' ? 'brass' : 'neutral'}>{titleCase(u.role)}</Badge>
              </Td>
              <Td>
                <StatusBadge status={u.status} />
              </Td>
              <Td className="text-mute">{date(u.createdAt)}</Td>
              <Td className="text-mute">{u.lastLoginAt ? relativeTime(u.lastLoginAt) : 'Never'}</Td>
              <Td className="text-right">
                {u.role !== 'ADMIN' && u.id !== me.id && (
                  <Button
                    size="sm"
                    variant={u.status === 'ACTIVE' ? 'ghost' : 'outline'}
                    onClick={() =>
                      changeStatus.mutate(
                        { id: u.id, status: u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' },
                        {
                          onSuccess: (x) => toast.success(`${x.fullName} ${x.status === 'ACTIVE' ? 'enabled' : 'disabled'}`),
                          onError: (e) => toast.error(errorMessage(e)),
                        },
                      )
                    }
                  >
                    {u.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                  </Button>
                )}
              </Td>
            </Tr>
          ))}
          {data?.content.length === 0 && <EmptyRow colSpan={6}>No people match.</EmptyRow>}
        </tbody>
      </Table>
      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-[13px] text-mute">
          Page {data.page + 1} of {data.totalPages}
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button size="sm" variant="outline" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
      <CreateManagerDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function CreateManagerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateManager();
  const form = useForm<z.infer<typeof managerSchema>>({ resolver: zodResolver(managerSchema) });
  const e = form.formState.errors;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add a manager"
      description="Managers run offerings, approvals, investor follow-up, withdrawals and exits. Share the temporary password securely — they can change it after signing in."
    >
      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const manager = await create.mutateAsync(values);
            toast.success(`${manager.fullName} can now sign in`);
            form.reset();
            onClose();
          } catch (error) {
            const problem = toProblem(error);
            Object.entries(problem.errors ?? {}).forEach(([field, message]) => form.setError(field as 'email', { message }));
            toast.error(problem.detail);
          }
        })}
      >
        <Input label="Full name" error={e.fullName?.message} {...form.register('fullName')} />
        <Input label="Work email" type="email" error={e.email?.message} {...form.register('email')} />
        <Input label="Phone (optional)" error={e.phone?.message} {...form.register('phone')} />
        <Input label="Temporary password" type="text" error={e.password?.message} {...form.register('password')} />
        <Button type="submit" className="w-full" size="lg" loading={create.isPending}>
          Create manager
        </Button>
      </form>
    </Dialog>
  );
}
