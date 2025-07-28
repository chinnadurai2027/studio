
"use client";

import { useEffect, useState } from 'react';
import type { CVE } from '@/types/cve';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface ProductVulnerability {
  name: string;
  count: number;
}

export default function AffectedProductsPage() {
  const [products, setProducts] = useState<ProductVulnerability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAndProcessCVEs() {
      try {
        const res = await fetch('/api/nvd?resultsPerPage=2000'); 
        if (!res.ok) {
          throw new Error('Failed to fetch vulnerabilities from NVD API.');
        }
        const data = await res.json();
        const cves: CVE[] = data.cves;

        const productCounts: { [key: string]: number } = {};
        cves.forEach(cve => {
          cve.affectedProducts.forEach(product => {
            if (product !== "N/A") {
                if (productCounts[product]) {
                productCounts[product]++;
                } else {
                productCounts[product] = 1;
                }
            }
          });
        });

        const productList = Object.entries(productCounts)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count);
        
        setProducts(productList);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchAndProcessCVEs();
  }, []);

  return (
    <div className="p-4 md:p-6 grid gap-6">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Affected Products</h1>
      <p className="text-muted-foreground">
        A list of products and the number of recent vulnerabilities associated with them.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Product Vulnerability Counts</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : error ? (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>
                    {error}
                </AlertDescription>
            </Alert>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Name</TableHead>
                  <TableHead className="text-right">Vulnerability Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map(product => (
                  <TableRow key={product.name}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={product.count > 5 ? 'destructive' : product.count > 2 ? 'default' : 'secondary'}>
                        {product.count}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
