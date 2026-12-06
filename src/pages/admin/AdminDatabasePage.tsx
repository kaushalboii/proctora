import React, { useEffect, useState } from 'react';
import { Database, ShieldCheck, RefreshCw, Activity, Eye } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { CollectionOverview, databaseService } from '@/services/database/databaseService';
import { AuditLog, MonitoringEvent } from '@/types';
import { formatDateTime } from '@/utils/format';

export const AdminDatabasePage: React.FC = () => {
  const { backendMode } = useAuth();
  const { toast } = useToast();
  const [collections, setCollections] = useState<CollectionOverview[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [monitoring, setMonitoring] = useState<MonitoringEvent[]>([]);

  const loadDatabaseState = () => {
    Promise.all([
      databaseService.getCollectionStats(),
      databaseService.listAuditLogs(),
      databaseService.listMonitoringEvents(),
    ]).then(([cols, logs, mon]) => {
      setCollections(cols);
      setAuditLogs(logs);
      setMonitoring(mon);
    });
  };

  useEffect(() => {
    loadDatabaseState();
  }, []);

  const handleResetDemo = () => {
    databaseService.resetSandbox();
    loadDatabaseState();
    toast({
      title: 'Demo Sandbox Reset',
      description: 'Restored baseline institutional sample records.',
      variant: 'success',
    });
  };

  return (
    <AppShell
      title="Cloud Database Management (Module 3)"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Cloud Database' }]}
      actions={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Badge variant="navy">Cloud Firestore Architecture</Badge>
            <Badge variant={backendMode === 'demo' ? 'warning' : 'success'}>
              {backendMode === 'demo' ? 'Local Sandbox Store' : 'Connected to Firestore'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadDatabaseState}>
              <RefreshCw className="h-4 w-4" />
              Refresh Stats
            </Button>
            {backendMode === 'demo' && (
              <Button variant="outline" size="sm" onClick={handleResetDemo}>
                Reset Sample Data
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-5 flex items-start gap-3">
            <Database className="h-5 w-5 text-[#2563EB] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#0F2942]">7 Primary Collections</p>
              <p className="text-xs text-slate-500 mt-1">
                Normalized Firestore schema with composite indexes &amp; subcollection isolation.
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#0F2942]">Answer-Key Isolation</p>
              <p className="text-xs text-slate-500 mt-1">
                `questionBanks` and `privateQuestions` are locked to administrator claims only.
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-start gap-3">
            <Activity className="h-5 w-5 text-violet-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#0F2942]">Atomic Transactions</p>
              <p className="text-xs text-slate-500 mt-1">
                Exam attempts, submissions, and grading run inside server-verified transactions.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="collections">
        <TabsList>
          <TabsTrigger value="collections">Firestore Collections</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs ({auditLogs.length})</TabsTrigger>
          <TabsTrigger value="monitoring">Tab Visibility Events ({monitoring.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="collections">
          <Card>
            <CardHeader>
              <CardTitle>Collection Inventory &amp; Security Rules Matrix</CardTitle>
              <CardDescription>
                Live document counts and Firestore Security Rules access enforcement policies.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Collection</TableHead>
                    <TableHead>Documents</TableHead>
                    <TableHead>Security Policy</TableHead>
                    <TableHead>Role in PROCTORA</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {collections.map((col) => (
                    <TableRow key={col.collection}>
                      <TableCell className="font-mono text-xs font-semibold text-[#0F2942]">
                        {col.collection}
                      </TableCell>
                      <TableCell>
                        <Badge variant="primary">{col.count}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-700">{col.accessPolicy}</TableCell>
                      <TableCell className="text-xs text-slate-500">{col.purpose}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle>System Audit Logs</CardTitle>
              <CardDescription>
                Immutable operational events written by Cloud Functions (read-only for admins).
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((log) => (
                    <TableRow key={log.logId}>
                      <TableCell className="font-mono text-xs font-semibold text-[#0F2942]">
                        {log.action}
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge variant="outline" className="mr-1.5 capitalize">
                          {log.actorRole}
                        </Badge>
                        <span className="font-mono text-slate-500">{log.actorUid}</span>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {log.targetType}: {log.targetId}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {formatDateTime(log.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#2563EB]" />
                Optional Browser Visibility Telemetry
              </CardTitle>
              <CardDescription>
                Records tab-visibility transitions reported during attempts for post-exam review.
                Browser telemetry is advisory and never claimed as cheat-proof enforcement.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {monitoring.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  No tab-visibility events recorded yet.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead>Student UID</TableHead>
                      <TableHead>Attempt ID</TableHead>
                      <TableHead>Timestamp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monitoring.map((ev) => (
                      <TableRow key={ev.eventId}>
                        <TableCell>
                          <Badge variant="warning">{ev.eventType}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{ev.studentId}</TableCell>
                        <TableCell className="font-mono text-xs">{ev.attemptId}</TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {formatDateTime(ev.timestamp)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
};
