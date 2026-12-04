'use client';

import { useMemo } from 'react';
import { Archive, PhoneCall, UserCheck, UserPlus } from 'lucide-react';
import { ClientRecord } from '@/lib/client-schema';
import { StatusFilter } from './ClientSidebar';

interface DashboardStatsProps {
  clients: ClientRecord[];
  statusFilter: StatusFilter;
  onSelectStatusFilter: (status: StatusFilter) => void;
}

interface StatCardConfig {
  id: 'all' | 'active' | 'new' | 'archived';
  label: string;
  count: number;
  filterValue: StatusFilter;
  iconBgClass: string;
  labelColorClass: string;
  description: string;
  icon: 'all' | 'active' | 'new' | 'archived';
}

function formatShare(count: number, total: number, emptyText: string, suffix: string): string {
  if (total === 0) return emptyText;
  const pct = Math.round((count / total) * 100);
  return `${pct}% ${suffix}`;
}

export function DashboardStats({
  clients,
  statusFilter,
  onSelectStatusFilter,
}: DashboardStatsProps) {
  const counts = useMemo(() => {
    let active = 0;
    let fresh = 0;
    let archived = 0;
    let reachable = 0;

    for (const c of clients) {
      const st = c.data.clientStatus || 'New';
      if (st === 'Active') {
        active += 1;
      } else if (st === 'Inactive' || st === 'Archived') {
        archived += 1;
      } else {
        fresh += 1;
      }

      if (
        c.data.primaryMobile ||
        c.data.secondaryMobile ||
        c.data.whatsappNumber ||
        c.data.companyMobile ||
        c.data.primaryEmail
      ) {
        reachable += 1;
      }
    }

    return {
      total: clients.length,
      active,
      fresh,
      archived,
      reachable,
    };
  }, [clients]);

  const cards: StatCardConfig[] = [
    {
      id: 'all',
      label: 'All Clients',
      count: counts.total,
      filterValue: 'All',
      iconBgClass: 'cube-3d-dark',
      labelColorClass: 'text-slate-700',
      description:
        counts.total === 0
          ? 'Ready for your directory'
          : `${counts.reachable} with direct contact info`,
      icon: 'all',
    },
    {
      id: 'active',
      label: 'Active Clients',
      count: counts.active,
      filterValue: 'Active',
      iconBgClass: 'cube-3d-emerald',
      labelColorClass: 'text-emerald-700',
      description: formatShare(
        counts.active,
        counts.total,
        'No active clients yet',
        'of directory'
      ),
      icon: 'active',
    },
    {
      id: 'new',
      label: 'New Clients',
      count: counts.fresh,
      filterValue: 'New',
      iconBgClass: 'cube-3d-blue',
      labelColorClass: 'text-blue-700',
      description: formatShare(
        counts.fresh,
        counts.total,
        'No new clients yet',
        'of directory'
      ),
      icon: 'new',
    },
    {
      id: 'archived',
      label: 'Inactive / Archived',
      count: counts.archived,
      filterValue: 'Inactive',
      iconBgClass: 'cube-3d-rose',
      labelColorClass: 'text-rose-700',
      description: formatShare(
        counts.archived,
        counts.total,
        'Inactive & archived records',
        'inactive / archived'
      ),
      icon: 'archived',
    },
  ];

  const renderIcon = (kind: StatCardConfig['icon']) => {
    switch (kind) {
      case 'all':
        return <PhoneCall className="h-4 w-4" />;
      case 'active':
        return <UserCheck className="h-4 w-4" />;
      case 'new':
        return <UserPlus className="h-4 w-4" />;
      case 'archived':
        return <Archive className="h-4 w-4" />;
    }
  };

  return (
    <section
      aria-label="Dashboard Overview"
      className="max-w-6xl mb-6"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((card) => {
          const isSelected =
            card.filterValue === 'All'
              ? statusFilter === 'All'
              : statusFilter === card.filterValue;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                onSelectStatusFilter(
                  card.filterValue === 'All'
                    ? 'All'
                    : isSelected
                      ? 'All'
                      : card.filterValue
                )
              }
              aria-pressed={isSelected}
              className={`card-3d group text-left rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isSelected && card.filterValue !== 'All'
                  ? '!border-blue-500 !border-b-blue-600 ring-2 ring-blue-500/20'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${card.labelColorClass}`}>
                  {card.label}
                </span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${card.iconBgClass}`}
                >
                  {renderIcon(card.icon)}
                </span>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 tracking-tight">
                  {card.count}
                </p>
                {isSelected && card.filterValue !== 'All' && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                    Filtered
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 truncate">{card.description}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
