import { Head } from '@inertiajs/react';
import { Clipboard, Terminal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useClipboard } from '@/hooks/use-clipboard';

type ImportRun = {
    id: number;
    provider: string;
    started_at: string | null;
    finished_at: string | null;
    records_imported: number;
    duplicates: number;
    failed: number;
    status: string;
    message: string | null;
};

type Pagination<T> = {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    from: number | null;
    to: number | null;
    total: number;
};

type Props = {
    imports: Pagination<ImportRun>;
    endpoint: string;
};

export default function ImportsIndex({ imports, endpoint }: Props) {
    const [copied, copyToClipboard] = useClipboard();
    const curl = `curl -X POST "${endpoint}" -H "Authorization: Bearer $SETEL_IMPORT_TOKEN" -H "Content-Type: application/json" -d "{\"transactions\":[{\"receipt_no\":\"R123\",\"transaction_date\":\"2026-07-08\",\"station_name\":\"PETRONAS\",\"fuel_type\":\"RON95\",\"litres\":20.5,\"price_per_litre\":2.05,\"total\":42.03}]}"`;

    return (
        <>
            <Head title="Imports" />
            <div className="flex h-full flex-1 flex-col gap-5 overflow-x-auto p-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-normal">Imports</h1>
                    <p className="text-sm text-muted-foreground">
                        API endpoint and sync history for Android automation.
                    </p>
                </div>

                <Card className="rounded-lg shadow-xs">
                    <CardHeader>
                        <CardTitle>Automation Endpoint</CardTitle>
                        <CardDescription>
                            Set `SETEL_IMPORT_TOKEN` in `.env`, then send Setel receipt payloads here.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col gap-2 rounded-md border bg-muted/40 p-3 md:flex-row md:items-center md:justify-between">
                            <code className="break-all text-sm">{endpoint}</code>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => copyToClipboard(endpoint)}
                            >
                                <Clipboard />
                                {copied ? 'Copied' : 'Copy'}
                            </Button>
                        </div>
                        <div className="rounded-md border bg-zinc-950 p-4 text-zinc-50">
                            <div className="mb-2 flex items-center gap-2 text-sm text-zinc-300">
                                <Terminal className="size-4" />
                                Sample import request
                            </div>
                            <code className="block whitespace-pre-wrap break-all text-xs">{curl}</code>
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-lg shadow-xs">
                    <CardHeader>
                        <CardTitle>Sync History</CardTitle>
                        <CardDescription>
                            Showing {imports.from ?? 0}-{imports.to ?? 0} of {imports.total} import runs.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <table className="w-full min-w-[820px] text-sm">
                            <thead className="border-b text-left text-muted-foreground">
                                <tr>
                                    <th className="py-2 font-medium">Started</th>
                                    <th className="py-2 font-medium">Provider</th>
                                    <th className="py-2 font-medium">Status</th>
                                    <th className="py-2 text-right font-medium">Imported</th>
                                    <th className="py-2 text-right font-medium">Duplicates</th>
                                    <th className="py-2 text-right font-medium">Failed</th>
                                    <th className="py-2 font-medium">Message</th>
                                </tr>
                            </thead>
                            <tbody>
                                {imports.data.map((item) => (
                                    <tr key={item.id} className="border-b last:border-0">
                                        <td className="py-3">{item.started_at ? new Date(item.started_at).toLocaleString() : '-'}</td>
                                        <td className="py-3 uppercase">{item.provider}</td>
                                        <td className="py-3">
                                            <Badge variant={item.failed > 0 ? 'destructive' : 'secondary'}>{item.status}</Badge>
                                        </td>
                                        <td className="py-3 text-right">{item.records_imported}</td>
                                        <td className="py-3 text-right">{item.duplicates}</td>
                                        <td className="py-3 text-right">{item.failed}</td>
                                        <td className="py-3 text-muted-foreground">{item.message ?? '-'}</td>
                                    </tr>
                                ))}
                                {imports.data.length === 0 && (
                                    <tr>
                                        <td className="py-8 text-center text-muted-foreground" colSpan={7}>
                                            No import runs have been recorded yet.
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

ImportsIndex.layout = () => ({
    breadcrumbs: [
        {
            title: 'Imports',
            href: '/imports',
        },
    ],
});
