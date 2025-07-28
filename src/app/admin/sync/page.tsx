
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, DatabaseZap } from 'lucide-react';
import { SyncOutput, syncNvdData } from '@/ai/flows/sync-flow';
import Link from 'next/link';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function SyncPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SyncOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSync = async () => {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const response = await syncNvdData();
      if (response.error) {
        // Don't throw, just set the error state to be displayed in the UI
        setError(response.error);
        toast({
            title: "Sync Failed",
            description: "Could not sync data. See details on the page.",
            variant: "destructive",
        });
      } else {
        setResult(response);
        toast({
            title: "Sync Complete",
            description: `Successfully wrote ${response.totalWritten} CVEs to the database.`,
        });
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(errorMessage);
      toast({
        title: "Sync Failed",
        description: "An unexpected error occurred. See details on the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 grid gap-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <DatabaseZap className="w-8 h-8 text-primary" />
          Sync Center
        </h1>
        <p className="text-muted-foreground">
          Populate the Firestore database with the latest vulnerability data from the NVD.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>NVD Data Synchronization</CardTitle>
          <CardDescription>
            Click the button below to start the process. This will fetch the latest CVEs from the National Vulnerability Database and write them to your Firestore 'cves' collection. This may take a few minutes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertTitle>Sync Error</AlertTitle>
              <AlertDescription>
                <p>{error}</p>
                {(error.includes('service-account.json') || error.includes('credentials')) && (
                    <p className="mt-2">
                    Please follow the instructions in the{' '}
                    <Link href="/docs" className="underline font-semibold">documentation</Link>
                    {' '}to set up your service account credentials.
                    </p>
                )}
              </AlertDescription>
            </Alert>
          )}
          <Button onClick={handleSync} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Syncing... Please wait.
              </>
            ) : (
              "Start Data Sync"
            )}
          </Button>
        </CardContent>
      </Card>

      {result && result.status !== "Error" && (
        <Card className="max-w-2xl">
            <CardHeader>
                <CardTitle>Sync Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <p><strong>Status:</strong> {result.status}</p>
                <p><strong>Total Fetched from NVD:</strong> {result.totalFetched}</p>
                <p><strong>Total Written to Firestore:</strong> {result.totalWritten}</p>
                <p><strong>Total Skipped:</strong> {result.totalSkipped}</p>
            </CardContent>
        </Card>
      )}
    </div>
  );
}
