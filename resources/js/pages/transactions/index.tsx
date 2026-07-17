import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import type { FormEvent} from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type Transaction = {
    id: number;
    transaction_id: string | null;
    receipt_no: string | null;
    transaction_date: string | null;
    transaction_time: string | null;
    station_name: string | null;
    fuel_type: string | null;
    litres: string | null;
    price_per_litre: string | null;
    total: string | null;
    payment_method: string | null;
    vehicle: string | null;
    plate_number: string | null;
};

type Pagination<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    from: number | null;
    to: number | null;
    total: number;
};

type Props = {
    transactions: Pagination<Transaction>;
    filters: {
        search: string;
        fuel_type: string;
    };
    fuelTypes: string[];
};

const currency = new Intl.NumberFormat('en-MY', {
    style: 'currency',
    currency: 'MYR',
});

const number = new Intl.NumberFormat('en-MY', {
    maximumFractionDigits: 3,
});

export default function TransactionsIndex({
    transactions,
    filters,
    fuelTypes,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [fuelType, setFuelType] = useState(filters.fuel_type || 'all');

    function submit(event: FormEvent) {
        event.preventDefault();

        router.get(
            '/transactions',
            {
                search,
                fuel_type: fuelType === 'all' ? undefined : fuelType,
            },
            {
                preserveState: true,
                replace: true,
            },
        );
    }

    return (
        <>
            <Head title="Transactions" />
            <div className="flex h-full flex-1 flex-col gap-5 overflow-x-auto p-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-normal">Transactions</h1>
                    <p className="text-sm text-muted-foreground">
                        Search and review archived Setel receipt data.
                    </p>
                </div>

                <Card className="rounded-lg shadow-xs">
                    <CardHeader>
                        <CardTitle>Archive</CardTitle>
                        <CardDescription>
                            Showing {transactions.from ?? 0}-{transactions.to ?? 0} of {transactions.total} records.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form className="grid gap-3 md:grid-cols-[1fr_12rem_auto]" onSubmit={submit}>
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-9"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search station, receipt, fuel, vehicle"
                                />
                            </div>
                            <Select value={fuelType} onValueChange={setFuelType}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Fuel type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All fuel</SelectItem>
                                    {fuelTypes.map((item) => (
                                        <SelectItem key={item} value={item}>
                                            {item}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button type="submit">Filter</Button>
                        </form>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[980px] text-sm">
                                <thead className="border-b text-left text-muted-foreground">
                                    <tr>
                                        <th className="py-2 font-medium">Date</th>
                                        <th className="py-2 font-medium">Station</th>
                                        <th className="py-2 font-medium">Receipt</th>
                                        <th className="py-2 font-medium">Fuel</th>
                                        <th className="py-2 text-right font-medium">Litres</th>
                                        <th className="py-2 text-right font-medium">RM/L</th>
                                        <th className="py-2 text-right font-medium">Total</th>
                                        <th className="py-2 font-medium">Payment</th>
                                        <th className="py-2 font-medium">Vehicle</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions.data.map((transaction) => (
                                        <tr key={transaction.id} className="border-b last:border-0">
                                            <td className="py-3">
                                                {transaction.transaction_date ?? '-'}
                                                {transaction.transaction_time && (
                                                    <span className="block text-xs text-muted-foreground">
                                                        {transaction.transaction_time}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3">{transaction.station_name ?? '-'}</td>
                                            <td className="py-3">{transaction.receipt_no ?? transaction.transaction_id ?? '-'}</td>
                                            <td className="py-3">{transaction.fuel_type ?? '-'}</td>
                                            <td className="py-3 text-right">
                                                {transaction.litres ? number.format(Number(transaction.litres)) : '-'}
                                            </td>
                                            <td className="py-3 text-right">
                                                {transaction.price_per_litre
                                                    ? currency.format(Number(transaction.price_per_litre))
                                                    : '-'}
                                            </td>
                                            <td className="py-3 text-right">
                                                {transaction.total ? currency.format(Number(transaction.total)) : '-'}
                                            </td>
                                            <td className="py-3">{transaction.payment_method ?? '-'}</td>
                                            <td className="py-3">
                                                {transaction.vehicle ?? '-'}
                                                {transaction.plate_number && (
                                                    <span className="block text-xs text-muted-foreground">
                                                        {transaction.plate_number}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {transactions.data.length === 0 && (
                                        <tr>
                                            <td className="py-8 text-center text-muted-foreground" colSpan={9}>
                                                No transactions match the current filters.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {transactions.links.map((link) => (
                                <Button
                                    key={link.label}
                                    asChild={Boolean(link.url)}
                                    disabled={!link.url}
                                    size="sm"
                                    variant={link.active ? 'default' : 'outline'}
                                >
                                    {link.url ? (
                                        <Link href={link.url} preserveState>
                                            <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                        </Link>
                                    ) : (
                                        <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                    )}
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

TransactionsIndex.layout = () => ({
    breadcrumbs: [
        {
            title: 'Transactions',
            href: '/transactions',
        },
    ],
});
