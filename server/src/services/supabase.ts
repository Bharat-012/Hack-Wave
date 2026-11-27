import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ENV } from '../config/env.js';
import {
  PointTransaction,
  Quest,
  QuestMember,
  Report,
  ReportEvent,
  ReportEvidence,
  UserProfile,
} from '../types/index.js';

class SupabaseService {
  private client: SupabaseClient | null = null;
  private isConfigured: boolean = false;
  private lastHealthCheck: { connected: boolean; checkedAt: string; error?: string } = {
    connected: false,
    checkedAt: new Date().toISOString(),
  };

  constructor() {
    this.init();
  }

  private init() {
    const url = ENV.SUPABASE_URL?.trim();
    // Prefer service role key for full backend authority, fallback to anon key if service role is missing
    const key = (ENV.SUPABASE_SERVICE_ROLE_KEY || ENV.SUPABASE_ANON_KEY || '').trim();

    if (url && key && url.startsWith('http')) {
      try {
        this.client = createClient(url, key, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        });
        this.isConfigured = true;
        console.log('🔌 Supabase client initialized with endpoint:', url);
      } catch (err: any) {
        console.warn('⚠️ Failed to initialize Supabase client:', err.message);
        this.client = null;
        this.isConfigured = false;
      }
    } else {
      this.isConfigured = false;
      this.client = null;
    }
  }

  public isAvailable(): boolean {
    return this.isConfigured && this.client !== null;
  }

  public async checkHealth(): Promise<{
    configured: boolean;
    connected: boolean;
    message: string;
    error?: string;
  }> {
    if (!this.isAvailable() || !this.client) {
      return {
        configured: false,
        connected: false,
        message: 'Supabase credentials not configured. Running in In-Memory Mode (storage is temporary).',
      };
    }

    try {
      // Query reports count with limit 1 to verify connectivity and table existence
      const { data, error } = await this.client
        .from('reports')
        .select('id', { count: 'exact', head: true });

      if (error) {
        this.lastHealthCheck = {
          connected: false,
          checkedAt: new Date().toISOString(),
          error: error.message,
        };
        return {
          configured: true,
          connected: false,
          message: `Supabase query failed: ${error.message}`,
          error: error.message,
        };
      }

      this.lastHealthCheck = {
        connected: true,
        checkedAt: new Date().toISOString(),
      };
      return {
        configured: true,
        connected: true,
        message: 'Connected to Supabase PostgreSQL database.',
      };
    } catch (err: any) {
      this.lastHealthCheck = {
        connected: false,
        checkedAt: new Date().toISOString(),
        error: err.message,
      };
      return {
        configured: true,
        connected: false,
        message: `Supabase network/connection error: ${err.message}`,
        error: err.message,
      };
    }
  }

  // --- Reports ---

  public async fetchReports(): Promise<Report[] | null> {
    if (!this.isAvailable() || !this.client) return null;
    try {
      const { data, error } = await this.client
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Failed to fetch reports from Supabase:', error.message);
        return null;
      }
      return data as Report[];
    } catch (err) {
      console.warn('Supabase fetchReports exception:', err);
      return null;
    }
  }

  public async saveReport(report: Report): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('reports').upsert({
        id: report.id,
        reporter_id: report.reporter_id,
        title: report.title,
        description: report.description,
        category: report.category,
        severity: report.severity,
        status: report.status,
        latitude: report.latitude,
        longitude: report.longitude,
        address: report.address,
        image_url: report.image_url,
        ai_analysis: report.ai_analysis,
        supports_count: report.supports_count,
        evidence_count: report.evidence_count,
        resolution_type: report.resolution_type,
        is_demo: report.is_demo,
        created_at: report.created_at,
        updated_at: report.updated_at,
      });

      if (error) {
        console.warn(`Failed to persist report ${report.id} to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase saveReport exception:', err);
      return false;
    }
  }

  // --- Report Events (Audit Trail) ---

  public async fetchReportEvents(): Promise<ReportEvent[] | null> {
    if (!this.isAvailable() || !this.client) return null;
    try {
      const { data, error } = await this.client
        .from('report_events')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('Failed to fetch report_events from Supabase:', error.message);
        return null;
      }
      return data as ReportEvent[];
    } catch (err) {
      console.warn('Supabase fetchReportEvents exception:', err);
      return null;
    }
  }

  public async saveReportEvent(event: ReportEvent): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('report_events').insert({
        id: event.id,
        report_id: event.report_id,
        actor_id: event.actor_id,
        from_status: event.from_status,
        to_status: event.to_status,
        reason: event.reason,
        created_at: event.created_at,
      });

      if (error) {
        console.warn(`Failed to persist event ${event.id} to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase saveReportEvent exception:', err);
      return false;
    }
  }

  // --- Report Evidence ---

  public async fetchReportEvidence(): Promise<ReportEvidence[] | null> {
    if (!this.isAvailable() || !this.client) return null;
    try {
      const { data, error } = await this.client.from('report_evidence').select('*');
      if (error) {
        console.warn('Failed to fetch report_evidence from Supabase:', error.message);
        return null;
      }
      return data as ReportEvidence[];
    } catch (err) {
      console.warn('Supabase fetchReportEvidence exception:', err);
      return null;
    }
  }

  public async saveReportEvidence(evidence: ReportEvidence): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('report_evidence').upsert({
        id: evidence.id,
        report_id: evidence.report_id,
        user_id: evidence.user_id,
        image_url: evidence.image_url,
        notes: evidence.notes,
        status: evidence.status,
        reviewer_id: evidence.reviewer_id,
        reviewed_at: evidence.reviewed_at,
        is_demo: evidence.is_demo,
        created_at: evidence.created_at,
      });

      if (error) {
        console.warn(`Failed to persist evidence ${evidence.id} to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase saveReportEvidence exception:', err);
      return false;
    }
  }

  // --- Report Supports ---

  public async saveReportSupport(support: {
    id: string;
    report_id: string;
    user_id: string;
    created_at: string;
  }): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('report_supports').insert(support);
      if (error) {
        console.warn(`Failed to persist support to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase saveReportSupport exception:', err);
      return false;
    }
  }

  // --- Quests ---

  public async fetchQuests(): Promise<Quest[] | null> {
    if (!this.isAvailable() || !this.client) return null;
    try {
      const { data, error } = await this.client.from('quests').select('*');
      if (error) {
        console.warn('Failed to fetch quests from Supabase:', error.message);
        return null;
      }
      return data as Quest[];
    } catch (err) {
      console.warn('Supabase fetchQuests exception:', err);
      return null;
    }
  }

  public async saveQuest(quest: Quest): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('quests').upsert({
        id: quest.id,
        report_id: quest.report_id,
        title: quest.title,
        objective: quest.objective,
        suggested_actions: quest.suggested_actions,
        status: quest.status,
        target_contributors: quest.target_contributors,
        current_contributors: quest.current_contributors,
        points_reward: quest.points_reward,
        is_demo: quest.is_demo,
        created_at: quest.created_at,
        completed_at: quest.completed_at,
      });

      if (error) {
        console.warn(`Failed to persist quest ${quest.id} to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase saveQuest exception:', err);
      return false;
    }
  }

  public async saveQuestMember(member: QuestMember): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('quest_members').upsert({
        id: member.id,
        quest_id: member.quest_id,
        user_id: member.user_id,
        joined_at: member.joined_at,
        contributed: member.contributed,
      });

      if (error) {
        console.warn(`Failed to persist quest member to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase saveQuestMember exception:', err);
      return false;
    }
  }

  // --- Point Transactions ---

  public async savePointTransaction(tx: PointTransaction): Promise<boolean> {
    if (!this.isAvailable() || !this.client) return false;
    try {
      const { error } = await this.client.from('point_transactions').insert({
        id: tx.id,
        user_id: tx.user_id,
        points: tx.points,
        event_type: tx.event_type,
        source_id: tx.source_id,
        idempotency_key: tx.idempotency_key,
        created_at: tx.created_at,
      });

      if (error) {
        console.warn(`Failed to persist point transaction to Supabase:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Supabase savePointTransaction exception:', err);
      return false;
    }
  }
}

export const supabaseService = new SupabaseService();
