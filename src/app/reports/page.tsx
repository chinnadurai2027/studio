
"use client";

import { useState } from 'react';
import { DateRange } from 'react-day-picker';
import { format, formatISO } from 'date-fns';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { CVE } from '@/types/cve';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, Download, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerateReport = async () => {
    if (!dateRange?.from || !dateRange?.to) {
      toast({
        title: "Date range required",
        description: "Please select a start and end date for the report.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const from = formatISO(dateRange.from, { representation: 'date' }) + 'T00:00:00.000Z';
      const to = formatISO(dateRange.to, { representation: 'date' }) + 'T23:59:59.999Z';

      const res = await fetch(`/api/nvd?pubStartDate=${from}&pubEndDate=${to}`); 
      if (!res.ok) throw new Error("Failed to fetch CVE data from the NVD API.");
      
      const data = await res.json();
      const filteredCves: CVE[] = data.cves;

      if (filteredCves.length === 0) {
        toast({
          title: "No data found",
          description: "No vulnerabilities were found in the selected date range.",
        });
        setLoading(false);
        return;
      }

      generatePdf(filteredCves, dateRange);

    } catch (error) {
      console.error(error);
      toast({
        title: "Report Generation Failed",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  const generatePdf = (cves: CVE[], range: DateRange) => {
    const doc = new jsPDF();
    
    doc.text("Vulnerability Report", 14, 20);
    doc.setFontSize(10);
    doc.text(`Date Range: ${format(range.from!, "LLL dd, y")} to ${format(range.to!, "LLL dd, y")}`, 14, 28);
    
    (doc as any).autoTable({
        startY: 35,
        head: [['CVE ID', 'Severity', 'CVSS Score', 'Description', 'Published Date']],
        body: cves.map(cve => [
            cve.id,
            cve.severity,
            cve.cvssScore.toFixed(1),
            cve.description.slice(0, 100) + (cve.description.length > 100 ? '...' : ''),
            format(new Date(cve.publishedDate), "yyyy-MM-dd")
        ]),
        headStyles: { fillColor: [66, 153, 225] }, // primary color
    });

    doc.save(`vulnerability-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
  };


  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <h1 className="text-3xl font-bold tracking-tight font-headline">Generate Report</h1>
      <p className="text-muted-foreground">
        Create and download a PDF summary of vulnerabilities within a specific date range from the NVD.
      </p>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Report Parameters</CardTitle>
          <CardDescription>Select the date range for your vulnerability report.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Date range</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !dateRange && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} -{" "}
                        {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleGenerateReport} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Download Report
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
