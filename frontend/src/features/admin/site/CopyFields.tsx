import { Input } from '@/components/ui/Field';
import { dictionaries } from '@/i18n/locales';
import { builtIn, builtInList, COPY_SECTIONS, type CopySectionId, type FieldDef, type ListDef } from '@/site/copySchema';
import { isLocalized } from '@/site/useSite';
import type { LocalizedText, SiteContent } from '@/types/api';
import { Bilingual, FieldLabel, ListEditor, Panel, type SectionProps } from './parts';

type Stored = Record<string, unknown>;

const en = dictionaries.en;
const hi = dictionaries.hi;

/** What a field shows in the editor: the admin's override, or the built-in English and Hindi. */
function current(section: CopySectionId, field: FieldDef, stored: unknown): LocalizedText | string {
  if (field.kind === 'plain') return typeof stored === 'string' ? stored : builtIn(en, section, field);
  if (isLocalized(stored)) return { en: stored.en ?? '', hi: stored.hi ?? '' };
  return { en: builtIn(en, section, field), hi: builtIn(hi, section, field) };
}

/** A list's items in the stored shape, from the override or zipped from both built-in dictionaries. */
function currentList(section: CopySectionId, list: ListDef, stored: unknown): unknown[] {
  if (Array.isArray(stored)) return stored;
  const enItems = builtInList(en, section, list);
  const hiItems = builtInList(hi, section, list);
  return enItems.map((item, i) => {
    if (list.item === 'text') return { en: String(item ?? ''), hi: String(hiItems[i] ?? '') };
    const enRecord = (item ?? {}) as Stored;
    const hiRecord = (hiItems[i] ?? {}) as Stored;
    return Object.fromEntries(
      (list.item as FieldDef[]).map((f) => [
        f.key,
        f.kind === 'plain' ? String(enRecord[f.key] ?? '') : { en: String(enRecord[f.key] ?? ''), hi: String(hiRecord[f.key] ?? '') },
      ]),
    );
  });
}

function blankItem(list: ListDef): unknown {
  if (list.item === 'text') return { en: '', hi: '' };
  return Object.fromEntries((list.item as FieldDef[]).map((f) => [f.key, f.kind === 'plain' ? '' : { en: '', hi: '' }]));
}

/**
 * The editable copy of one landing section, generated from its schema: every line shows what visitors see now
 * (the built-in text until someone changes it), edited lines get a dot and a reset, and lists can be reordered.
 */
export function CopyFields({
  section,
  draft,
  update,
  errors,
  title,
  subtitle,
  only,
}: SectionProps & {
  section: CopySectionId;
  title?: string;
  subtitle?: string;
  /** Limit to these field keys (when a section editor places some fields itself). */
  only?: string[];
}) {
  const def = COPY_SECTIONS[section];
  const stored = (draft.copy?.[section] ?? {}) as Stored;
  const fields = only ? def.fields.filter((f) => only.includes(f.key)) : def.fields;

  const write = (fn: (copy: Stored) => void) =>
    update((d: SiteContent) => {
      d.copy = d.copy ?? {};
      const copy = (d.copy[section] = { ...(d.copy[section] ?? {}) }) as Stored;
      fn(copy);
      if (Object.keys(copy).length === 0) delete d.copy[section];
    });

  return (
    <div className="space-y-5">
      {fields.length > 0 && (
        <Panel
          title={title ?? 'Text'}
          subtitle={subtitle ?? 'What visitors read, in English and Hindi. Edited lines are marked; “Default” brings back the original.'}
        >
          <div className="grid gap-x-6 gap-y-5 xl:grid-cols-2">
            {fields.map((field) => {
              const value = current(section, field, stored[field.key]);
              const edited = stored[field.key] !== undefined;
              const reset = () => write((c) => void delete c[field.key]);
              if (typeof value === 'string') {
                return (
                  <div key={field.key} className="flex flex-col gap-1.5">
                    <FieldLabel label={field.label} edited={edited} onReset={reset} />
                    <Input aria-label={field.label} value={value} hint={field.hint} onChange={(e) => write((c) => void (c[field.key] = e.target.value))} />
                  </div>
                );
              }
              return (
                <Bilingual
                  key={field.key}
                  className={field.kind === 'long' ? 'xl:col-span-2' : undefined}
                  label={field.label}
                  hint={field.hint}
                  multiline={field.kind === 'long'}
                  stacked={field.kind !== 'long'}
                  value={value}
                  errors={errors}
                  path={`copy.${section}.${field.key}`}
                  edited={edited}
                  onReset={reset}
                  onChange={(v) => write((c) => void (c[field.key] = v))}
                />
              );
            })}
          </div>
        </Panel>
      )}

      {!only &&
        def.lists?.map((list) => {
          const items = currentList(section, list, stored[list.key]);
          const setItems = (fn: (items: unknown[]) => void) =>
            write((c) => {
              const next = structuredClone(items);
              fn(next);
              c[list.key] = next;
            });
          return (
            <ListEditor
              key={list.key}
              title={list.label}
              subtitle={list.hint ? `${list.hint} Up to ${list.max}.` : `Up to ${list.max}. Shown in this order.`}
              items={items}
              addLabel={`Add ${list.itemLabel.toLowerCase()}`}
              max={list.max}
              compact={list.item === 'text'}
              edited={stored[list.key] !== undefined}
              onReset={() => write((c) => void delete c[list.key])}
              onAdd={() => setItems((all) => void all.push(blankItem(list)))}
              onMove={(from, to) => setItems((all) => void all.splice(to, 0, ...all.splice(from, 1)))}
              onRemove={(i) => setItems((all) => void all.splice(i, 1))}
              render={(item, i) =>
                list.item === 'text' ? (
                  <Bilingual
                    label={list.itemLabel}
                    stacked
                    value={item as LocalizedText}
                    errors={errors}
                    path={`copy.${section}.${list.key}[${i}]`}
                    onChange={(v) => setItems((all) => void (all[i] = v))}
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {(list.item as FieldDef[]).map((f) => {
                      const value = (item as Stored)[f.key];
                      return f.kind === 'plain' ? (
                        <Input
                          key={f.key}
                          label={f.label}
                          value={String(value ?? '')}
                          onChange={(e) => setItems((all) => void ((all[i] as Stored)[f.key] = e.target.value))}
                        />
                      ) : (
                        <Bilingual
                          key={f.key}
                          className={f.kind === 'long' ? 'md:col-span-2' : undefined}
                          label={f.label}
                          multiline={f.kind === 'long'}
                          value={(isLocalized(value) ? value : { en: '', hi: '' }) as LocalizedText}
                          errors={errors}
                          path={`copy.${section}.${list.key}[${i}].${f.key}`}
                          onChange={(v) => setItems((all) => void ((all[i] as Stored)[f.key] = v))}
                        />
                      );
                    })}
                  </div>
                )
              }
            />
          );
        })}
    </div>
  );
}
