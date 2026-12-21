import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ExternalLink,
  GraduationCap,
  Paperclip,
  Plus,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useEntries } from '@/hooks/useArchiveData';
import type { ArchiveEntry, Category } from '@/types/archive';
import {
  CATEGORY_MAP,
  LEARNING_CATEGORIES,
  entryHasAnyCategory,
  entryHasCategory,
  getEntryCategories,
} from '@/utils/categories';
import { safeExternalUrl } from '@/utils/cn';
import { formatShortDate, getEntrySortDate } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { EntryFormModal } from '@/components/shared/EntryFormModal';
import { QuickAddBar } from '@/components/shared/QuickAddBar';

type LearningTab = 'all' | 'certifications' | 'courses' | 'books' | 'explorations' | 'history';

export function LearningPage() {
  const { openEntryDetail } = useApp();
  const { entries } = useEntries();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as LearningTab) || 'all';
  const [tab, setTab] = useState<LearningTab>(initialTab);
  const [issuerFilter, setIssuerFilter] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [formCategory, setFormCategory] = useState<Category>('certification');

  useEffect(() => {
    const paramTab = searchParams.get('tab') as LearningTab | null;
    if (paramTab) setTab(paramTab);
  }, [searchParams]);

  const learningItems = useMemo(
    () => entries.filter((e) => entryHasAnyCategory(e, LEARNING_CATEGORIES)),
    [entries]
  );

  const issuers = useMemo(() => {
    const set = new Set<string>();
    for (const item of learningItems) {
      if (item.issuer) set.add(item.issuer);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [learningItems]);

  const filtered = useMemo(() => {
    return learningItems.filter((item) => {
      if (tab === 'certifications' && !entryHasCategory(item, 'certification')) return false;
      if (tab === 'courses' && !entryHasCategory(item, 'course')) return false;
      if (tab === 'books' && !entryHasCategory(item, 'book')) return false;
      if (tab === 'explorations' && !entryHasCategory(item, 'technical_exploration')) return false;
      if (tab === 'history' && item.status !== 'completed') return false;
      if (issuerFilter !== 'all' && item.issuer !== issuerFilter) return false;
      return true;
    });
  }, [learningItems, tab, issuerFilter]);

  const certifications = useMemo(
    () => filtered.filter((i) => entryHasCategory(i, 'certification')),
    [filtered]
  );

  const nonCerts = useMemo(
    () =>
      tab === 'all'
        ? filtered.filter((i) => !entryHasCategory(i, 'certification'))
        : filtered,
    [filtered, tab]
  );

  const completionGroups = useMemo(() => {
    const completed = [...filtered]
      .filter((i) => i.status === 'completed')
      .sort((a, b) => getEntrySortDate(b).localeCompare(getEntrySortDate(a)));
    const map = new Map<string, ArchiveEntry[]>();
    for (const item of completed) {
      const year = getEntrySortDate(item).slice(0, 4) || 'Undated';
      const arr = map.get(year) || [];
      arr.push(item);
      map.set(year, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleTabChange = (next: LearningTab) => {
    setTab(next);
    setSearchParams(next === 'all' ? {} : { tab: next });
  };

  const openCreate = (cat: Category) => {
    setFormCategory(cat);
    setFormOpen(true);
  };

  const tabs: { id: LearningTab; label: string }[] = [
    { id: 'all', label: 'All learning' },
    { id: 'certifications', label: 'Certifications gallery' },
    { id: 'courses', label: 'Courses' },
    { id: 'books', label: 'Books' },
    { id: 'explorations', label: 'Explorations' },
    { id: 'history', label: 'Completion history' },
  ];

  const stats = useMemo(
    () => ({
      certs: learningItems.filter((i) => entryHasCategory(i, 'certification')).length,
      books: learningItems.filter((i) => entryHasCategory(i, 'book')).length,
      completed: learningItems.filter((i) => i.status === 'completed').length,
      inProgress: learningItems.filter((i) => i.status === 'in_progress').length,
    }),
    [learningItems]
  );

  return (
    <div className="space-y-7">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div className="space-y-1">
          <h1 className="font-serif text-[34px] font-normal leading-tight text-ink">
            Learning &amp; Certifications
          </h1>
          <p className="text-sm text-ink-secondary">
            Preserve courses, books, badges, and credentials from Cisco, AWS, ServiceNow, Kaggle, and beyond — including the quiet wins off your resume.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" onClick={() => openCreate('book')}>
            <BookOpen className="h-4 w-4" />
            Add book
          </Button>
          <Button variant="outline" onClick={() => openCreate('course')}>
            <GraduationCap className="h-4 w-4" />
            Add course
          </Button>
          <Button onClick={() => openCreate('certification')}>
            <Plus className="h-4 w-4" />
            Add certification
          </Button>
        </div>
      </header>

      {/* Instant name-only quick add / paste list */}
      <QuickAddBar
        categories={['course', 'certification', 'book', 'technical_exploration']}
        defaultCategory={tab === 'books' ? 'book' : tab === 'certifications' ? 'certification' : 'course'}
        defaultStatus="completed"
        placeholder="Type a course, certification, or book name (or paste multiple lines)..."
      />

      {/* Subtle summary strip */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-ink-secondary">
        <div>
          <span className="font-serif text-2xl text-ink mr-2">{stats.certs}</span>
          <span>certifications recorded</span>
        </div>
        <div className="h-4 w-px bg-border hidden sm:block" />
        <div>
          <span className="font-serif text-2xl text-ink mr-2">{stats.books}</span>
          <span>books</span>
        </div>
        <div className="h-4 w-px bg-border hidden sm:block" />
        <div>
          <span className="font-serif text-2xl text-ink mr-2">{stats.completed}</span>
          <span>completed</span>
        </div>
        <div className="h-4 w-px bg-border hidden sm:block" />
        <div>
          <span className="font-serif text-2xl text-ink mr-2">{stats.inProgress}</span>
          <span>in progress</span>
        </div>
      </div>

      {/* Tabs + Issuer filter */}
      <div className="space-y-3">
        <div className="flex items-center gap-1 overflow-x-auto border-b border-border pb-px">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabChange(t.id)}
              className={`shrink-0 border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-accent text-ink'
                  : 'border-transparent text-ink-secondary hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {issuers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-ink-muted">Issuer:</span>
            <button
              type="button"
              onClick={() => setIssuerFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                issuerFilter === 'all'
                  ? 'bg-accent text-accent-fg'
                  : 'bg-surface-muted/70 text-ink-secondary hover:text-ink'
              }`}
            >
              All
            </button>
            {issuers.map((iss) => (
              <button
                key={iss}
                type="button"
                onClick={() => setIssuerFilter(iss)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  issuerFilter === iss
                    ? 'bg-accent text-accent-fg'
                    : 'bg-surface-muted/70 text-ink-secondary hover:text-ink'
                }`}
              >
                {iss}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No learning records here yet"
          description="Record a certification, online course, or technical experiment. Attach local PDFs or images and keep notes on what you actually learned."
          action={
            <Button
              onClick={() =>
                openCreate(
                  tab === 'courses' ? 'course' : tab === 'books' ? 'book' : 'certification'
                )
              }
            >
              <Plus className="h-4 w-4" />
              Add learning record
            </Button>
          }
        />
      ) : tab === 'history' ? (
        /* Chronological Completion History */
        <div className="space-y-8">
          {completionGroups.map(([year, items]) => (
            <section key={year} className="space-y-3">
              <h2 className="font-serif text-2xl font-normal text-ink border-b border-border pb-2">
                {year}
              </h2>
              <div className="relative pl-6 border-l border-border-strong/60 space-y-4">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openEntryDetail(item.id)}
                    className="editorial-card editorial-card-interactive relative block w-full rounded-xl p-4 text-left cursor-pointer"
                  >
                    <span className="absolute -left-[29px] top-5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-accent" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CategoryIcon category={item.category} size="sm" />
                        <span className="font-mono text-[11px] text-ink-muted">
                          {formatShortDate(getEntrySortDate(item))}
                        </span>
                        {item.issuer && (
                          <span className="text-xs font-medium text-ink-secondary">
                            · {item.issuer}
                          </span>
                        )}
                        {item.isDemo && <Badge variant="demo">Demo</Badge>}
                      </div>
                      <StatusBadge status={item.status} category={item.category} />
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl font-medium text-ink">
                      {item.title}
                    </h3>
                    {item.skills && item.skills.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.skills.map((skill) => (
                          <Badge key={skill} variant="olive">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Certifications Gallery */}
          {(tab === 'all' || tab === 'certifications') && certifications.length > 0 && (
            <section className="space-y-4">
              {tab === 'all' && (
                <h2 className="font-serif text-2xl font-normal text-ink">Certifications Gallery</h2>
              )}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {certifications.map((cert) => {
                  const verify = safeExternalUrl(cert.credentialUrl);
                  return (
                    <article
                      key={cert.id}
                      onClick={() => openEntryDetail(cert.id)}
                      className="editorial-card editorial-card-interactive group relative flex flex-col justify-between gap-5 rounded-xl p-6 cursor-pointer overflow-hidden"
                    >
                      {/* Subtle archival brass top accent */}
                      <div className="absolute inset-x-0 top-0 h-[3px] bg-ochre/55" />

                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-ochre/25 bg-ochre-soft text-ochre">
                              <Award className="h-4.5 w-4.5" strokeWidth={1.7} />
                            </div>
                            <div>
                              <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                                {cert.issuer || 'Issuing organisation'}
                              </p>
                              {cert.platform && (
                                <p className="text-xs text-ink-secondary">{cert.platform}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {cert.isDemo && <Badge variant="demo">Demo</Badge>}
                            <StatusBadge status={cert.status} category={cert.category} />
                          </div>
                        </div>

                        <h3 className="font-serif text-[23px] font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                          {cert.title}
                        </h3>

                        {cert.notes && (
                          <p className="text-[13px] leading-relaxed text-ink-secondary line-clamp-2">
                            {cert.notes}
                          </p>
                        )}

                        {cert.skills && cert.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {cert.skills.map((skill) => (
                              <Badge key={skill} variant="default">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-ink-muted">
                        <span className="font-mono">
                          {cert.completionDate
                            ? `Completed ${formatShortDate(cert.completionDate)}`
                            : cert.startDate
                              ? `Started ${formatShortDate(cert.startDate)}`
                              : 'No date set'}
                        </span>
                        <div className="flex items-center gap-3">
                          {cert.credentialId && (
                            <span className="font-mono text-[11px] truncate max-w-[140px]">
                              ID: {cert.credentialId}
                            </span>
                          )}
                          {cert.certificateFileName && (
                            <span className="inline-flex items-center gap-1 text-accent">
                              <Paperclip className="h-3 w-3" />
                              File
                            </span>
                          )}
                          {verify && (
                            <a
                              href={verify}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-ochre hover:underline"
                            >
                              Verify
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Courses, Books & Technical Explorations */}
          {tab !== 'certifications' && nonCerts.length > 0 && (
            <section className="space-y-4">
              {tab === 'all' && (
                <h2 className="font-serif text-2xl font-normal text-ink">
                  Courses, Books &amp; Explorations
                </h2>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {nonCerts.map((item) => {
                  const extraCats = getEntryCategories(item).slice(1);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openEntryDetail(item.id)}
                      className="editorial-card editorial-card-interactive group flex flex-col justify-between gap-4 rounded-xl p-5 text-left cursor-pointer"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <CategoryIcon category={item.category} withContainer size="sm" />
                            {extraCats.length > 0 && (
                              <span className="truncate text-[10px] font-medium text-ink-muted">
                                +{extraCats.map((c) => CATEGORY_MAP[c].shortLabel).join(', ')}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {item.isDemo && <Badge variant="demo">Demo</Badge>}
                            <StatusBadge status={item.status} category={item.category} />
                          </div>
                        </div>
                        <h3 className="font-serif text-[20px] font-medium leading-snug text-ink group-hover:text-accent transition-colors line-clamp-2">
                          {item.title}
                        </h3>
                        {(item.platform || item.issuer) && (
                          <p className="text-xs text-ink-muted">
                            {[item.issuer, item.platform].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {item.skills && item.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {item.skills.slice(0, 3).map((s) => (
                              <span
                                key={s}
                                className="rounded bg-accent-soft/80 px-1.5 py-0.5 text-[10px] font-medium text-accent"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="border-t border-border/70 pt-2.5 text-[11px] font-mono text-ink-muted">
                        {formatShortDate(getEntrySortDate(item))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      <EntryFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultCategory={formCategory}
      />
    </div>
  );
}
