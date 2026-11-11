import { useState, type ClipboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, Check, FileClock, Loader2, RotateCcw, ShieldCheck, Stamp, TriangleAlert, Vault, X } from 'lucide-react';
import { toast } from 'sonner';
import { useReceivingAccount, useSaveReceivingAccount } from '@/api/admin';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Field';
import { PageLoader } from '@/components/ui/Spinner';
import { cn } from '@/lib/cn';
import { toProblem } from '@/lib/http';
import type { ReceivingAccount } from '@/types/api';

const FIELDS: { key: keyof ReceivingAccount; label: string }[] = [
  { key: 'accountName', label: 'Account name' },
  { key: 'accountNumber', label: 'Account number' },
  { key: 'ifsc', label: 'IFSC' },
  { key: 'bankName', label: 'Bank' },
  { key: 'branch', label: 'Branch' },
];

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

function problemsOf(a: ReceivingAccount, confirm: string): Partial<Record<keyof ReceivingAccount | 'confirm', string>> {
  const p: Partial<Record<keyof ReceivingAccount | 'confirm', string>> = {};
  if (!a.accountName.trim()) p.accountName = 'Required — exactly as the bank has it.';
  if (!/^[0-9]{9,18}$/.test(a.accountNumber)) p.accountNumber = '9 to 18 digits.';
  if (!IFSC.test(a.ifsc)) p.ifsc = 'Four letters, a zero, then six letters or digits.';
  if (!a.bankName.trim()) p.bankName = 'Required.';
  if (!a.branch.trim()) p.branch = 'Required.';
  if (confirm !== a.accountNumber) p.confirm = 'Doesn’t match the account number.';
  return p;
}

/** "45922499999999" → "4592 2499 9999 99", easier to read back against a cheque. */
const grouped = (digits: string) => digits.replace(/(.{4})/g, '$1 ').trim();

const titleCase = (s: string) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());

interface IfscEntry {
  BANK: string;
  BRANCH: string;
  CITY: string;
  NEFT: boolean;
  RTGS: boolean;
  IMPS: boolean;
}

/** The RBI's IFSC directory, as published by Razorpay — only the (public) IFSC is sent. */
function useIfscLookup(ifsc: string) {
  return useQuery({
    queryKey: ['ifsc', ifsc],
    enabled: IFSC.test(ifsc),
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ signal }): Promise<IfscEntry | null> => {
      const response = await fetch(`https://ifsc.razorpay.com/${ifsc}`, { signal });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('lookup failed');
      return response.json();
    },
  });
}

/** Admin → Receiving account: the bank account investors transfer subscription money to. */
export function ReceivingAccountPage() {
  const { data, isError, refetch } = useReceivingAccount();
  const [edited, setEdited] = useState<ReceivingAccount | null>(null);
  const [confirm, setConfirm] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [justSaved, setJustSaved] = useState(0);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

  if (!data) {
    return isError ? (
      <div className="grid min-h-[50vh] place-items-center text-center">
        <div>
          <p className="text-[15px] text-umber">Couldn’t load the receiving account.</p>
          <Button className="mt-4" variant="outline" icon={<RotateCcw className="size-4" />} onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </div>
    ) : (
      <PageLoader />
    );
  }

  const saved = data.account;
  const draft = edited ?? saved;
  const dirty = FIELDS.some(({ key }) => draft[key] !== saved[key]);
  const numberChanged = draft.accountNumber !== saved.accountNumber;
  // Re-typing is asked for only when the number itself changes.
  const problems = problemsOf(draft, numberChanged ? confirm : draft.accountNumber);
  const invalid = Object.keys(problems).length > 0;
  const set = (key: keyof ReceivingAccount, value: string) => {
    setServerErrors({});
    setEdited({ ...draft, [key]: value });
  };
  const discard = () => {
    setEdited(null);
    setConfirm('');
    setServerErrors({});
  };
  const shown = (key: keyof ReceivingAccount | 'confirm') => serverErrors[key === 'confirm' ? 'confirmed' : `account.${key}`] ?? problems[key];

  return (
    <div className="pb-28">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow text-brass-deep">Administration</div>
          <h1 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-tight">Receiving account</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-mute">
            Where investors send money when they pay by bank transfer. A change applies to every transfer from the moment you save it — including people already
            on the payment step.
          </p>
        </div>
        <Link to="/admin/audit" className="inline-flex items-center gap-1.5 text-[13px] text-umber hover:text-ink">
          <FileClock className="size-4" /> Every change is in the audit trail
        </Link>
      </header>

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="xl:sticky xl:top-6">
          <AccountCard account={draft} saved={saved} editing={dirty} stamp={justSaved} />
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-mute">
            <ShieldCheck className="size-4 text-moss" />
            {data.updatedBy ? `Last changed by ${data.updatedBy}` : 'Set up when this page launched'} ·{' '}
            {new Date(data.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
          <Appears />
        </div>

        <div className="rounded-[28px] bg-paper p-6 ring-1 ring-ink/[0.07] sm:p-8">
          <h2 className="font-display text-2xl">Account details</h2>
          <p className="mt-1 text-[13.5px] text-mute">Copy them from a cancelled cheque or the bank’s welcome letter, not from a message.</p>

          <div className="mt-6 grid gap-5">
            <Input
              label="Account name"
              value={draft.accountName}
              onChange={(e) => set('accountName', e.target.value)}
              error={shown('accountName')}
              hint="Exactly as the bank has it — investors’ banks check the name."
              maxLength={120}
              autoComplete="off"
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Account number"
                value={draft.accountNumber}
                onChange={(e) => {
                  set('accountNumber', e.target.value.replace(/\D/g, ''));
                  setConfirm('');
                }}
                error={shown('accountNumber')}
                inputMode="numeric"
                maxLength={18}
                autoComplete="off"
                className="[&_input]:font-mono"
              />
              <AnimatePresence initial={false}>
                {numberChanged && (
                  <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
                    <Input
                      label="Type it again"
                      value={confirm}
                      onChange={(e) => {
                        setServerErrors({});
                        setConfirm(e.target.value.replace(/\D/g, ''));
                      }}
                      onPaste={(e: ClipboardEvent) => {
                        e.preventDefault();
                        toast('Type it in, please', { description: 'Re-typing catches a wrong digit; pasting would copy it.' });
                      }}
                      error={confirm.length >= draft.accountNumber.length ? shown('confirm') : undefined}
                      hint={confirm && confirm === draft.accountNumber ? <MatchHint /> : 'As banks ask when you add a payee.'}
                      inputMode="numeric"
                      maxLength={18}
                      autoComplete="off"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div>
              <Input
                label="IFSC"
                value={draft.ifsc}
                onChange={(e) => set('ifsc', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                error={shown('ifsc')}
                maxLength={11}
                autoComplete="off"
                className="[&_input]:font-mono"
              />
              <IfscCheck account={draft} onUse={(bankName, branch) => setEdited({ ...draft, bankName, branch })} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Bank" value={draft.bankName} onChange={(e) => set('bankName', e.target.value)} error={shown('bankName')} maxLength={80} />
              <Input label="Branch" value={draft.branch} onChange={(e) => set('branch', e.target.value)} error={shown('branch')} maxLength={80} />
            </div>
          </div>
        </div>
      </div>

      <SaveBar
        dirty={dirty}
        invalid={invalid}
        message={Object.keys(problems).join() === 'confirm' ? 'Type the account number again to confirm it' : undefined}
        onDiscard={discard}
        onReview={() => setReviewing(true)}
      />

      <ReviewDialog
        open={reviewing}
        before={saved}
        after={draft}
        basedOn={data.updatedAt}
        confirmAccountNumber={numberChanged ? confirm : draft.accountNumber}
        onClose={() => setReviewing(false)}
        onSaved={() => {
          setReviewing(false);
          setEdited(null);
          setConfirm('');
          setJustSaved((n) => n + 1);
        }}
        onFieldErrors={(errors) => {
          setReviewing(false);
          setServerErrors(errors);
        }}
      />
    </div>
  );
}

function MatchHint() {
  return (
    <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="inline-flex items-center gap-1 text-moss">
      <Check className="size-3.5" /> Matches
    </motion.span>
  );
}

/** Checks the IFSC against the RBI directory and offers its bank and branch. */
function IfscCheck({ account, onUse }: { account: ReceivingAccount; onUse: (bankName: string, branch: string) => void }) {
  const { data, isFetching, isError } = useIfscLookup(account.ifsc);
  if (!IFSC.test(account.ifsc)) return null;
  const tone = 'mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-3 text-[13px]';

  if (isFetching) {
    return (
      <div className={cn(tone, 'bg-sand/60 text-mute')}>
        <Loader2 className="size-4 animate-spin" /> Looking up {account.ifsc} in the RBI directory…
      </div>
    );
  }
  if (isError) {
    return <div className={cn(tone, 'bg-sand/60 text-mute')}>Couldn’t reach the IFSC directory just now — check the code against a cheque.</div>;
  }
  if (data === null) {
    return (
      <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={cn(tone, 'bg-rust/10 text-rust')}>
        <TriangleAlert className="size-4" /> {account.ifsc} isn’t in the RBI directory. Double-check it — transfers to an unknown IFSC fail.
      </motion.div>
    );
  }
  if (!data) return null;
  const branch = `${titleCase(data.BRANCH)}, ${titleCase(data.CITY)}`;
  const differs = data.BANK.toLowerCase() !== account.bankName.trim().toLowerCase() || !account.branch.trim();
  const rails = (['NEFT', 'RTGS', 'IMPS'] as const).filter((r) => data[r]);
  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={cn(tone, 'bg-moss/10 text-ink')}>
      <BadgeCheck className="size-4 shrink-0 text-moss" />
      <span className="min-w-0 flex-1">
        <b className="font-medium">{data.BANK}</b> · {branch}
      </span>
      <span className="flex gap-1">
        {rails.map((r) => (
          <span key={r} className="rounded-full bg-moss/15 px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-moss">
            {r}
          </span>
        ))}
      </span>
      {differs && (
        <button
          type="button"
          onClick={() => onUse(data.BANK, branch)}
          className="rounded-full bg-ink px-3 py-1 text-[12px] text-paper transition hover:bg-ink-soft"
        >
          Use these
        </button>
      )}
    </motion.div>
  );
}

/** The account as a cheque leaf: what investors are shown, with anything you've changed glowing until it's saved. */
function AccountCard({ account, saved, editing, stamp }: { account: ReceivingAccount; saved: ReceivingAccount; editing: boolean; stamp: number }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 200, damping: 20 });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), { stiffness: 200, damping: 20 });
  const changed = (key: keyof ReceivingAccount) => account[key] !== saved[key];

  return (
    <div style={{ perspective: 1400 }}>
      <motion.div
        key={stamp}
        initial={stamp ? { rotateY: -180, opacity: 0.4 } : false}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 90, damping: 16 }}
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        className="relative aspect-[1.75/1] min-h-[250px] w-full overflow-hidden rounded-[28px] bg-ink p-6 text-paper shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] sm:p-8"
      >
        <Guilloche />
        <div className="relative flex h-full flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <Line glow={changed('bankName')} className="font-display text-[clamp(22px,2.6vw,30px)] leading-none text-brass-light">
                {account.bankName || '—'}
              </Line>
              <Line glow={changed('branch')} className="mt-1.5 text-[12.5px] text-paper/60">
                {account.branch || '—'}
              </Line>
            </div>
            <span
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide',
                editing ? 'bg-brass/20 text-brass-light' : 'bg-moss/25 text-[#b9e3a8]',
              )}
            >
              <span className="relative flex size-2">
                <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', editing ? 'bg-brass' : 'bg-[#8fd47a]')} />
                <span className={cn('relative inline-flex size-2 rounded-full', editing ? 'bg-brass' : 'bg-[#8fd47a]')} />
              </span>
              {editing ? 'PREVIEW' : 'LIVE'}
            </span>
          </div>

          <div className="mt-auto">
            <div className="text-[10.5px] tracking-[0.2em] text-paper/45">ACCOUNT NUMBER</div>
            <div className="mt-1 font-mono text-[clamp(20px,3vw,32px)] tracking-[0.06em]">
              <Digits value={account.accountNumber} before={saved.accountNumber} />
            </div>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <div className="text-[10.5px] tracking-[0.2em] text-paper/45">PAY TO</div>
                <Line glow={changed('accountName')} className="truncate text-[14px] font-medium uppercase">
                  {account.accountName || '—'}
                </Line>
              </div>
              <div className="text-right">
                <div className="text-[10.5px] tracking-[0.2em] text-paper/45">IFSC</div>
                <Line glow={changed('ifsc')} className="font-mono text-[15px]">
                  {account.ifsc || '—'}
                </Line>
              </div>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {stamp > 0 && (
            <motion.div
              key={stamp}
              initial={{ scale: 2.4, opacity: 0, rotate: -24 }}
              animate={{ scale: 1, opacity: [0, 1, 1, 0], rotate: -12 }}
              transition={{ delay: 0.55, duration: 2.6, times: [0, 0.1, 0.75, 1], ease: 'easeOut' }}
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl border-[3px] border-[#8fd47a] px-5 py-2 font-display text-[26px] tracking-wider text-[#8fd47a]"
            >
              <span className="flex items-center gap-2">
                <Stamp className="size-6" /> NOW LIVE
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function Line({ glow, className, children }: { glow: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn('transition-[color,text-shadow] duration-500', className, glow && '!text-brass-light [text-shadow:0_0_18px_rgba(214,170,90,0.75)]')}>
      {children}
    </div>
  );
}

/** The number in groups of four; digits that differ from the saved account light up. */
function Digits({ value, before }: { value: string; before: string }) {
  if (!value) return <span className="text-paper/30">—</span>;
  return (
    <span>
      {grouped(value)
        .split('')
        .map((c, i) => {
          const at = i - Math.floor(i / 5); // position in the ungrouped number
          const glow = c !== ' ' && before[at] !== c;
          return (
            <motion.span
              key={`${i}-${c}`}
              initial={glow ? { y: -10, opacity: 0 } : false}
              animate={{ y: 0, opacity: 1 }}
              className={cn(glow && 'text-brass-light [text-shadow:0_0_14px_rgba(214,170,90,0.8)]')}
            >
              {c === ' ' ? ' ' : c}
            </motion.span>
          );
        })}
    </span>
  );
}

/** Fine engraved lines, like the security print on a cheque. */
function Guilloche() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-[0.16]" viewBox="0 0 400 230" preserveAspectRatio="none">
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${40 + i * 12} C 80 ${10 + i * 12}, 140 ${90 + i * 12}, 210 ${50 + i * 12} S 340 ${20 + i * 12}, 400 ${60 + i * 12}`}
          fill="none"
          stroke="var(--color-brass)"
          strokeWidth="0.6"
        />
      ))}
      <circle cx="350" cy="40" r="70" fill="none" stroke="var(--color-brass)" strokeWidth="0.6" strokeDasharray="2 3" />
      <circle cx="350" cy="40" r="52" fill="none" stroke="var(--color-brass)" strokeWidth="0.6" />
    </svg>
  );
}

function Appears() {
  const places = ['Invest → Bank transfer step', 'Complete your bank transfer (pending payments)'];
  return (
    <div className="mt-6 rounded-[22px] bg-sand/60 p-5 ring-1 ring-ink/[0.05]">
      <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
        <Vault className="size-4 text-brass-deep" /> Investors see this account on
      </div>
      <ul className="mt-3 space-y-2 text-[13px] text-umber">
        {places.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <ArrowRight className="size-3.5 text-brass" /> {p}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12.5px] text-mute">Each transfer carries the investor’s reference in its remarks, so the desk can match it on the statement.</p>
    </div>
  );
}

function SaveBar({
  dirty,
  invalid,
  message,
  onDiscard,
  onReview,
}: {
  dirty: boolean;
  invalid: boolean;
  message?: string;
  onDiscard: () => void;
  onReview: () => void;
}) {
  return (
    <AnimatePresence>
      {dirty && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-6 text-paper shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--color-ink)_80%,transparent)] lg:left-[288px]"
        >
          <span className="relative flex size-2.5 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brass opacity-70" />
            <span className="relative inline-flex size-2.5 rounded-full bg-brass" />
          </span>
          <span className="flex-1 truncate text-[13.5px]">{message ?? (invalid ? 'Fix the fields marked in red' : 'Unsaved account change')}</span>
          <Button size="sm" variant="ghost" className="text-paper hover:bg-paper/10" icon={<RotateCcw className="size-3.5" />} onClick={onDiscard}>
            Discard
          </Button>
          <Button size="sm" variant="brass" icon={<ShieldCheck className="size-4" />} disabled={invalid} onClick={onReview}>
            Review & switch
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Before → after, side by side, and a deliberate tick before money starts going somewhere else. */
function ReviewDialog({
  open,
  before,
  after,
  basedOn,
  confirmAccountNumber,
  onClose,
  onSaved,
  onFieldErrors,
}: {
  open: boolean;
  before: ReceivingAccount;
  after: ReceivingAccount;
  basedOn: string;
  confirmAccountNumber: string;
  onClose: () => void;
  onSaved: () => void;
  onFieldErrors: (errors: Record<string, string>) => void;
}) {
  const save = useSaveReceivingAccount();
  const [checked, setChecked] = useState(false);
  const close = () => {
    setChecked(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} title="Switch the receiving account?" description="Every bank transfer from now on goes to the new account.">
      <div className="space-y-2">
        {FIELDS.map(({ key, label }) => {
          const changed = before[key] !== after[key];
          const show = (v: string) => (key === 'accountNumber' ? grouped(v) : v);
          return (
            <div key={key} className={cn('rounded-2xl px-4 py-3 text-[13.5px]', changed ? 'bg-brass/10 ring-1 ring-brass/30' : 'bg-sand/50')}>
              <div className="text-[11px] tracking-wide text-mute uppercase">{label}</div>
              {changed ? (
                <div className="mt-1 grid gap-1 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <span className={cn('text-mute line-through', (key === 'accountNumber' || key === 'ifsc') && 'font-mono')}>{show(before[key])}</span>
                  <ArrowRight className="hidden size-4 text-brass-deep sm:block" />
                  <span className={cn('font-medium text-ink', (key === 'accountNumber' || key === 'ifsc') && 'font-mono')}>{show(after[key])}</span>
                </div>
              ) : (
                <div className={cn('mt-1 text-ink', (key === 'accountNumber' || key === 'ifsc') && 'font-mono')}>{show(after[key])}</div>
              )}
            </div>
          );
        })}
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-ink/10 p-4 text-[13.5px] text-umber transition hover:border-ink/25">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-ink)]" />
        I’ve checked these against a cancelled cheque or the bank’s own document, and the company holds this account.
      </label>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" icon={<X className="size-4" />} onClick={close}>
          Not yet
        </Button>
        <Button
          variant="primary"
          iconRight={<ArrowRight className="size-4" />}
          disabled={!checked}
          loading={save.isPending}
          onClick={() =>
            save.mutate(
              { account: after, confirmAccountNumber, basedOn },
              {
                onSuccess: () => {
                  setChecked(false);
                  onSaved();
                  toast.success('Receiving account switched', { description: 'Investors see the new account on their next bank transfer.' });
                },
                onError: (e) => {
                  const problem = toProblem(e);
                  if (problem.errors && Object.keys(problem.errors).length) onFieldErrors(problem.errors);
                  toast.error(problem.code === 'CONCURRENT_UPDATE' ? 'Someone else changed the account a moment ago — reload to see it.' : problem.detail);
                },
              },
            )
          }
        >
          Switch account
        </Button>
      </div>
    </Dialog>
  );
}
