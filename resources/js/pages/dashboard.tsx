import { Head } from '@inertiajs/react';
import { useState } from 'react';
import PendingInvitationsModal from '@/components/pending-invitations-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { DashboardInvitation } from '@/types';

const dashboardUrl = '/dashboard';

type Props = {
    pendingInvitations?: DashboardInvitation[];
    stats: {
        lifetimeSpending: number;
        thisMonthSpending: number;
        thisYearSpending: number;
        totalLitres: number;
        averagePrice: number | null;
        favouriteStation: string | null;
        transactionCount: number;
    };
    monthlySpending: { month: string; total: number }[];
    recentTransactions: {
        id: number;
        date: string | null;
        station: string | null;
        fuelType: string | null;
        litres: string | null;
        total: string | null;
    }[];
    latestImport: {
        started_at: string;
        records_imported: number;
        duplicates: number;
        failed: number;
        status: string;
    } | null;
};

const currency = new Intl.NumberFormat('en-MY', {
    style: 'currency',
    currency: 'MYR',
});

const number = new Intl.NumberFormat('en-MY', {
    maximumFractionDigits: 2,
});

function Stat({
    label,
    value,
    sub,
}: {
    label: string;
    value: string;
    sub?: string | null;
}) {
    return (
        <Card className="gap-3 rounded-lg py-4 shadow-xs">
            <CardHeader className="px-4">
                <CardDescription>{label}</CardDescription>
                <CardTitle className="text-2xl">{value}</CardTitle>
            </CardHeader>
            {sub && <CardContent className="px-4 text-sm text-muted-foreground">{sub}</CardContent>}
        </Card>
    );
}

export default function Dashboard({
    pendingInvitations = [],
    stats,
    monthlySpending,
    recentTransactions,
    latestImport,
}: Props) {
    const [showInvitations, setShowInvitations] = useState(
        pendingInvitations.length > 0,
    );
    const maxMonthly = Math.max(...monthlySpending.map((item) => item.total), 1);

    return (
        <>
            <Head title="Setel Archive" />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            <div className="flex h-full flex-1 flex-col gap-5 overflow-x-auto p-4">
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-normal">Setel Archive</h1>
                        <p className="text-sm text-muted-foreground">
                            Permanent fuel transaction history and spending analysis.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <a href="/imports">Import setup</a>
                    </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
                    <Stat label="Lifetime spending" value={currency.format(stats.lifetimeSpending)} sub={`${stats.transactionCount} transactions`} />
                    <Stat label="This month" value={currency.format(stats.thisMonthSpending)} />
                    <Stat label="This year" value={currency.format(stats.thisYearSpending)} />
                    <Stat label="Total litres" value={`${number.format(stats.totalLitres)} L`} />
                    <Stat label="Average RM/L" value={stats.averagePrice ? currency.format(stats.averagePrice) : '-'} />
                    <Stat label="Favourite station" value={stats.favouriteStation ?? '-'} />
                </div>

                <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
                    <Card className="rounded-lg shadow-xs">
                        <CardHeader>
                            <CardTitle>Monthly Spending</CardTitle>
                            <CardDescription>Last 12 months captured in the archive.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {monthlySpending.length === 0 && (
                                <p className="text-sm text-muted-foreground">No imported transactions yet.</p>
                            )}
                            {monthlySpending.map((item) => (
                                <div key={item.month} className="grid grid-cols-[5.5rem_1fr_6rem] items-center gap-3 text-sm">
                                    <span className="font-medium">{item.month}</span>
                                    <div className="h-3 overflow-hidden rounded bg-muted">
                                        <div
                                            className="h-full rounded bg-emerald-600"
                                            style={{ width: `${Math.max((item.total / maxMonthly) * 100, 3)}%` }}
                                        />
                                    </div>
                                    <span className="text-right text-muted-foreground">{currency.format(item.total)}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card className="rounded-lg shadow-xs">
                        <CardHeader>
                            <CardTitle>Latest Import</CardTitle>
                            <CardDescription>Most recent automation/API sync run.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {!latestImport && <p className="text-sm text-muted-foreground">No sync runs recorded yet.</p>}
                            {latestImport && (
                                <>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-muted-foreground">Status</span>
                                        <Badge variant={latestImport.failed > 0 ? 'destructive' : 'secondary'}>{latestImport.status}</Badge>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 text-center">
                                        <div className="rounded-md border p-3">
                                            <div className="text-lg font-semibold">{latestImport.records_imported}</div>
                                            <div className="text-xs text-muted-foreground">Imported</div>
                                        </div>
                                        <div className="rounded-md border p-3">
                                            <div className="text-lg font-semibold">{latestImport.duplicates}</div>
                                            <div className="text-xs text-muted-foreground">Duplicates</div>
                                        </div>
                                        <div className="rounded-md border p-3">
                                            <div className="text-lg font-semibold">{latestImport.failed}</div>
                                            <div className="text-xs text-muted-foreground">Failed</div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Card className="rounded-lg shadow-xs">
                    <CardHeader>
                        <CardTitle>Recent Transactions</CardTitle>
                        <CardDescription>Newest archived Setel receipts.</CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-sm">
                            <thead className="border-b text-left text-muted-foreground">
                                <tr>
                                    <th className="py-2 font-medium">Date</th>
                                    <th className="py-2 font-medium">Station</th>
                                    <th className="py-2 font-medium">Fuel</th>
                                    <th className="py-2 text-right font-medium">Litres</th>
                                    <th className="py-2 text-right font-medium">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentTransactions.map((transaction) => (
                                    <tr key={transaction.id} className="border-b last:border-0">
                                        <td className="py-3">{transaction.date ?? '-'}</td>
                                        <td className="py-3">{transaction.station ?? '-'}</td>
                                        <td className="py-3">{transaction.fuelType ?? '-'}</td>
                                        <td className="py-3 text-right">{transaction.litres ? number.format(Number(transaction.litres)) : '-'}</td>
                                        <td className="py-3 text-right">{transaction.total ? currency.format(Number(transaction.total)) : '-'}</td>
                                    </tr>
                                ))}
                                {recentTransactions.length === 0 && (
                                    <tr>
                                        <td className="py-6 text-center text-muted-foreground" colSpan={5}>
                                            Import transactions to populate the archive.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
                </div>
        </>
    );
}

Dashboard.layout = () => ({
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboardUrl,
        },
    ],
});
