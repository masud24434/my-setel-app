import { Head } from '@inertiajs/react';
import { Clipboard, Upload } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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

type UploadSummary = {
    imported: number;
    duplicates: number;
    failed: number;
    errors: string[];
    records_imported: number;
    status: string;
    message?: string | null;
};

export default function ImportsIndex({ imports, endpoint }: Props) {
    const [copied, copyToClipboard] = useClipboard();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [uploadMessage, setUploadMessage] = useState<string | null>(null);
    const [summary, setSummary] = useState<UploadSummary | null>(null);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!selectedFile) {
            setUploadError('Choose a CSV file before importing.');

            return;
        }

        setUploading(true);
        setUploadError(null);
        setUploadMessage(null);
        setSummary(null);

        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('metadata', JSON.stringify({
            source: 'csv_upload',
            filename: selectedFile.name,
        }));

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                body: formData,
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                },
            });

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(data?.message || 'The CSV could not be imported.');
            }

            setSummary(data as UploadSummary);
            setUploadMessage(`Imported ${data?.records_imported ?? 0} transactions from ${selectedFile.name}.`);
            window.location.reload();
        } catch (error) {
            setUploadError(error instanceof Error ? error.message : 'The CSV could not be imported.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <>
            <Head title="Imports" />
            <div className="flex h-full flex-1 flex-col gap-5 overflow-x-auto p-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-normal">Imports</h1>
                    <p className="text-sm text-muted-foreground">
                        Upload your Setel statement CSV and review your archive history.
                    </p>
                </div>

                <Card className="rounded-lg shadow-xs">
                    <CardHeader>
                        <CardTitle>Upload Setel Statement</CardTitle>
                        <CardDescription>
                            Choose a CSV export from Setel and send it to your archive importer.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="flex flex-col gap-2 rounded-md border bg-muted/40 p-3 md:flex-row md:items-center md:justify-between">
                                <code className="break-all text-sm">{endpoint}</code>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyToClipboard(endpoint)}
                                    type="button"
                                >
                                    <Clipboard />
                                    {copied ? 'Copied' : 'Copy'}
                                </Button>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium" htmlFor="setel-csv-upload">
                                    CSV file
                                </label>
                                <Input
                                    id="setel-csv-upload"
                                    type="file"
                                    accept=".csv,text/csv"
                                    onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                                />
                                <p className="text-sm text-muted-foreground">
                                    The importer will read the monthly statement format generated by Setel.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Button type="submit" disabled={uploading || !selectedFile}>
                                    <Upload className="mr-2 size-4" />
                                    {uploading ? 'Uploading...' : 'Import CSV'}
                                </Button>
                                {selectedFile && (
                                    <span className="text-sm text-muted-foreground">{selectedFile.name}</span>
                                )}
                            </div>

                            {uploadError && (
                                <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                                    {uploadError}
                                </div>
                            )}

                            {uploadMessage && (
                                <div className="rounded-md border border-emerald-600/20 bg-emerald-500/10 p-3 text-sm text-emerald-700">
                                    {uploadMessage}
                                </div>
                            )}

                            {summary && (
                                <div className="rounded-md border bg-muted/40 p-3 text-sm">
                                    <div className="mb-2 font-medium">Import summary</div>
                                    <div className="grid gap-1 md:grid-cols-3">
                                        <div>Imported: {summary.imported}</div>
                                        <div>Duplicates: {summary.duplicates}</div>
                                        <div>Failed: {summary.failed}</div>
                                    </div>
                                    {summary.errors.length > 0 && (
                                        <div className="mt-2 text-xs text-muted-foreground">
                                            {summary.errors.slice(0, 3).join(' • ')}
                                        </div>
                                    )}
                                </div>
                            )}
                        </form>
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
