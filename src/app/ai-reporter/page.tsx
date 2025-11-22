
"use client";

import { useState } from 'react';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarIcon, Sparkles, Loader2, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { generateReport, GenerateReportOutput } from '@/ai/flows/report-flow';
import { Skeleton } from '@/components/ui/skeleton';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';


export default function AiReporterPage() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<GenerateReportOutput | null>(null);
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
    setReport(null);

    try {
      const from = format(dateRange.from, "yyyy-MM-dd");
      const to = format(dateRange.to, "yyyy-MM-dd");
      const result = await generateReport({ startDate: from, endDate: to });
      setReport(result);
    } catch (error) {
      console.error(error);
      toast({
        title: "Report Generation Failed",
        description: error instanceof Error ? error.message : "An AI error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  const handleDownloadReport = () => {
    if (!report || !dateRange?.from || !dateRange?.to) {
        toast({
            title: "No report to download",
            description: "Please generate a report first.",
            variant: "destructive"
        });
        return;
    }

    const doc = new jsPDF();
    const margin = 14;
    let yPos = 20;

    doc.setFontSize(16);
    doc.text("AI-Generated Vulnerability Report", margin, yPos);
    yPos += 8;
    
    doc.setFontSize(10);
    doc.text(`Date Range: ${format(dateRange.from, "LLL dd, y")} to ${format(dateRange.to, "LLL dd, y")}`, margin, yPos);
    yPos += 15;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text("Executive Summary", margin, yPos);
    yPos += 7;
    
    doc.setFont('helvetica', 'normal');
    const summaryLines = doc.splitTextToSize(report.executiveSummary, 180);
    doc.text(summaryLines, margin, yPos);
    yPos += summaryLines.length * 5 + 10;
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text("Key Findings", margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    (doc as any).autoTable({
        startY: yPos,
        body: report.keyFindings.map(finding => [finding]),
        theme: 'grid',
        headStyles: {
            fillColor: [255, 255, 255],
            textColor: 0,
            lineWidth: 0
        },
        styles: {
            cellPadding: 2,
            fontSize: 10,
        },
        columnStyles: {
            0: { cellWidth: 180 },
        },
        showHead: 'never',
    });

    doc.save(`ai-vulnerability-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
  };

  return (
    <div className="p-4 md:p-6 grid gap-6 animate-fade-in-up">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-accent" />
          AI-Powered Report Generator
        </h1>
        <p className="text-muted-foreground">
          Let AI analyze vulnerability data within a date range and generate a concise summary report.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Report Parameters</CardTitle>
            <CardDescription>Select the date range for the AI to analyze.</CardDescription>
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
                    numberOfMonths={1}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleGenerateReport} disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate AI Report
                </>
              )}
            </Button>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle>Generated Report</CardTitle>
                <CardDescription>This is the AI-generated summary of the vulnerabilities.</CardDescription>
            </div>
             {report && !loading && (
                <Button onClick={handleDownloadReport} variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                </Button>
            )}
          </CardHeader>
          <CardContent>
            {loading && (
              <div className="space-y-4">
                <Skeleton className="h-6 mb-2 w-1/4" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-6 mt-4 mb-2 w-1/4" />
                <Skeleton className="h-48 w-full" />
              </div>
            )}
            {!loading && !report && (
              <div className="text-center text-muted-foreground py-12">
                <p>Your report will appear here once generated.</p>
              </div>
            )}
            {report && (
              <div className="space-y-4">
                <div>
                    <h3 className="font-semibold mb-2">Executive Summary</h3>
                    <Textarea
                        readOnly
                        value={report.executiveSummary}
                        className="h-32 bg-secondary/50"
                        />
                </div>
                 <div>
                    <h3 className="font-semibold mb-2">Key Findings</h3>
                    <Textarea
                        readOnly
                        value={report.keyFindings.map(finding => `- ${finding}`).join('\n')}
                        className="h-48 bg-secondary/50"
                        />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
