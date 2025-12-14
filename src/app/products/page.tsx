
import type { CVE } from '@/types/cve';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { transformNvdToCve } from '@/lib/utils';

interface ProductVulnerability {
  name: string;
  count: number;
}

async function getProducts(): Promise<{ products: ProductVulnerability[], error: string | null }> {
  try {
    const API_KEY = process.env.NVD_API_KEY;
    if (!API_KEY || API_KEY === 'YOUR_API_KEY_HERE') {
      throw new Error('The NVD_API_KEY is missing or invalid. Please add it to your .env file to use the app.');
    }
    
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=2000`;
    const res = await fetch(url, { 
      headers: { 'apiKey': API_KEY },
      next: { revalidate: 3600 } 
    }); 

    if (!res.ok) {
      throw new Error(`Failed to fetch vulnerabilities from NVD API. Status: ${res.status}`);
    }
    const data = await res.json();
    const nvdCves = data.vulnerabilities || [];
    const cves: CVE[] = nvdCves.map((v: any) => transformNvdToCve(v)).filter(Boolean);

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
    
    return { products: productList, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'An unknown error occurred';
    console.error("Error in getProducts:", message);
    return { products: [], error: message };
  }
}

export default async function AffectedProductsPage() {
  const { products, error } = await getProducts();

  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Affected Products</h1>
        <p className="text-muted-foreground">
          A list of products and the number of recent vulnerabilities associated with them.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Vulnerability Counts</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Loading Products</AlertTitle>
                <AlertDescription>
                    <p>{error}</p>
                    <p className="mt-2 text-xs">Please ensure your NVD_API_KEY is correct in the .env file and that the NVD services are available.</p>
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
