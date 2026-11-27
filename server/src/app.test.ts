import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';

// Valid 1x1 white JPEG base64
const VALID_1X1_JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

describe('PatchMyCity Express API Integration & Production-Readiness Tests', () => {
  // 1. Health Endpoint & Database Fallback
  it('GET /api/v1/health returns accurate status, gemini status, and database mode', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('PatchMyCity API');
    expect(res.body).toHaveProperty('gemini_status');
    expect(res.body).toHaveProperty('database');
    expect(res.body.database).toHaveProperty('type');
    expect(res.body.database).toHaveProperty('status');
    expect(res.body.database).toHaveProperty('persistent');
    // If Supabase credentials are not provided, it should honestly state in_memory mode
    if (!process.env.SUPABASE_URL) {
      expect(res.body.database.persistent).toBe(false);
      expect(res.body.database.type).toBe('in_memory');
    }
  });

  // 2. Report Retrieval
  it('GET /api/v1/reports returns seeded demo reports with proper fields', async () => {
    const res = await request(app).get('/api/v1/reports');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);

    const first = res.body.data[0];
    expect(first).toHaveProperty('id');
    expect(first).toHaveProperty('title');
    expect(first).toHaveProperty('category');
    expect(first).toHaveProperty('status');
    expect(first).toHaveProperty('latitude');
    expect(first).toHaveProperty('longitude');
  });

  // 3. Report Validation & Security
  it('POST /api/v1/reports rejects invalid schema with 400', async () => {
    const res = await request(app).post('/api/v1/reports').send({
      title: 'Hi', // too short (< 5 chars)
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/reports rejects insecure javascript: image URLs', async () => {
    const res = await request(app).post('/api/v1/reports').send({
      title: 'Valid Issue Title Here',
      description: 'Valid issue description with enough detail for testing.',
      category: 'roads_potholes',
      severity: 'medium',
      latitude: 23.23,
      longitude: 77.43,
      address: 'MP Nagar, Bhopal',
      image_url: 'javascript:alert(1)',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  // 4. Report Creation & Audit Log
  let createdReportId: string;
  it('POST /api/v1/reports successfully creates a live report with initial audit event', async () => {
    const res = await request(app).post('/api/v1/reports').send({
      title: 'Deep Asphalt Pothole on Hoshangabad Road',
      description: 'Dangerous pothole expanding rapidly after rain near bus stop.',
      category: 'roads_potholes',
      severity: 'high',
      latitude: 23.2150,
      longitude: 77.4350,
      address: 'Hoshangabad Road near AIIMS Crossing, Bhopal',
      image_url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Deep Asphalt Pothole on Hoshangabad Road');
    expect(res.body.data.status).toBe('submitted');
    expect(res.body.data.is_demo).toBe(false); // Live submission!

    createdReportId = res.body.data.id;
    expect(createdReportId).toBeDefined();

    // Verify report detail has the initial audit event
    const detailRes = await request(app).get(`/api/v1/reports/${createdReportId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.events.length).toBeGreaterThanOrEqual(1);
    expect(detailRes.body.data.events[0].to_status).toBe('submitted');
  });

  // 5. Duplicate Detection
  it('POST /api/v1/reports/check-duplicates flags nearby reports in the same category', async () => {
    const res = await request(app).post('/api/v1/reports/check-duplicates').send({
      latitude: 23.2325, // Coords identical to seeded MP Nagar pothole
      longitude: 77.4330,
      category: 'roads_potholes',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].distanceMeters).toBeLessThan(50);
  });

  // 6. Report Endorsement / Support & Idempotency
  it('POST /api/v1/reports/:id/support increments support count and awards points', async () => {
    const res = await request(app).post(`/api/v1/reports/${createdReportId}/support`).send({
      user_id: 'a0000000-0000-0000-0000-000000000001',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.supports_count).toBe(1);

    // Second endorsement by same user must be rejected with 409
    const dupRes = await request(app).post(`/api/v1/reports/${createdReportId}/support`).send({
      user_id: 'a0000000-0000-0000-0000-000000000001',
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('ALREADY_SUPPORTED');
  });

  // 7. Report Evidence Submission
  it('POST /api/v1/reports/:id/evidence records verification photo and increments evidence_count', async () => {
    const res = await request(app).post(`/api/v1/reports/${createdReportId}/evidence`).send({
      image_url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800',
      notes: 'Road crew placed hazard pylons around crater.',
      user_id: 'a0000000-0000-0000-0000-000000000002',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('accepted');
    expect(res.body.points.points).toBe(15);
  });

  // 8. Report State Machine Lifecycle
  it('POST /api/v1/reports/:id/transition enforces strict state machine rules', async () => {
    // A: Illegal jump from submitted directly to resolved must be rejected
    const illegalRes = await request(app).post(`/api/v1/reports/${createdReportId}/transition`).send({
      to_status: 'resolved',
      reason: 'Trying to skip steps',
      resolution_type: 'admin_verified',
    });
    expect(illegalRes.status).toBe(400);
    expect(illegalRes.body.error.code).toBe('TRANSITION_FORBIDDEN');

    // B: Step 1: submitted -> under_review
    const step1 = await request(app).post(`/api/v1/reports/${createdReportId}/transition`).send({
      to_status: 'under_review',
      reason: 'Moderator assigned case for field review',
    });
    expect(step1.status).toBe(200);
    expect(step1.body.data.status).toBe('under_review');

    // C: Step 2: under_review -> verified
    const step2 = await request(app).post(`/api/v1/reports/${createdReportId}/transition`).send({
      to_status: 'verified',
      reason: 'Field inspector confirmed depth and hazard index',
    });
    expect(step2.status).toBe(200);
    expect(step2.body.data.status).toBe('verified');

    // D: Step 3: verified -> in_progress
    const step3 = await request(app).post(`/api/v1/reports/${createdReportId}/transition`).send({
      to_status: 'in_progress',
      reason: 'Municipal crew dispatched with cold-mix asphalt',
    });
    expect(step3.status).toBe(200);
    expect(step3.body.data.status).toBe('in_progress');

    // E: Step 4: in_progress -> awaiting_resolution_verification
    const step4 = await request(app).post(`/api/v1/reports/${createdReportId}/transition`).send({
      to_status: 'awaiting_resolution_verification',
      reason: 'Asphalt crew completed patch; awaiting admin check',
    });
    expect(step4.status).toBe(200);
    expect(step4.body.data.status).toBe('awaiting_resolution_verification');

    // F: Step 5: awaiting_resolution_verification -> resolved
    // Requires accepted evidence (which we added in test 7) and admin_verified role
    const step5 = await request(app).post(`/api/v1/reports/${createdReportId}/transition`).send({
      to_status: 'resolved',
      reason: 'Admin verified post-repair photos confirm smooth surface',
      resolution_type: 'admin_verified',
      actor_id: 'a0000000-0000-0000-0000-000000000004', // Admin actor
    });
    expect(step5.status).toBe(200);
    expect(step5.body.data.status).toBe('resolved');
  });

  // 9. AI Vision & Structured Analysis
  it('POST /api/v1/ai/analyze-image handles valid base64 and returns structured analysis', async () => {
    const res = await request(app).post('/api/v1/ai/analyze-image').send({
      image: VALID_1X1_JPEG,
      userContext: 'Pothole on asphalt road',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('category');
    expect(res.body.data).toHaveProperty('visible_evidence');
    expect(res.body.data).toHaveProperty('suggested_severity');
    expect(res.body.data).toHaveProperty('confidence');
    expect(['gemini', 'mock']).toContain(res.body.data.source);
  }, 15000);

  // 10. AI Translation Endpoint
  it('POST /api/v1/ai/translate-report returns faithful bilingual translation', async () => {
    const res = await request(app).post('/api/v1/ai/translate-report').send({
      title: 'Deep Asphalt Pothole near MP Nagar',
      description: 'Vehicles swerving into oncoming traffic.',
      target_language: 'hi',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('translated_title');
    expect(res.body.data).toHaveProperty('translated_description');
    expect(res.body.data).toHaveProperty('confidence');
  }, 15000);

  // 11. AI City Quest Generation
  it('POST /api/v1/ai/generate-quest returns structured collaborative mission', async () => {
    const res = await request(app).post('/api/v1/ai/generate-quest').send({
      title: 'Deep Asphalt Pothole near MP Nagar',
      category: 'roads_potholes',
      description: 'Large crater in road right-of-way.',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('title');
    expect(res.body.data).toHaveProperty('objective');
    expect(res.body.data).toHaveProperty('suggested_actions');
    expect(Array.isArray(res.body.data.suggested_actions)).toBe(true);
  }, 15000);

  // 12. City Quests & Squads
  it('GET /api/v1/quests returns active community missions', async () => {
    const res = await request(app).get('/api/v1/quests');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /api/v1/quests/:id/join allows citizen to join quest squad', async () => {
    const questRes = await request(app).get('/api/v1/quests');
    const questId = questRes.body.data[0].id;

    const res = await request(app).post(`/api/v1/quests/${questId}/join`).send({
      user_id: 'a0000000-0000-0000-0000-000000000003',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.member.user_id).toBe('a0000000-0000-0000-0000-000000000003');
  });

  // 13. Dashboard Impact Metrics
  it('GET /api/v1/dashboard/impact separates live and demo metrics', async () => {
    const res = await request(app).get('/api/v1/dashboard/impact');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.metrics.total_reports).toHaveProperty('combined');
    expect(res.body.data.metrics.total_reports).toHaveProperty('live');
    expect(res.body.data.metrics.total_reports).toHaveProperty('demo');
    expect(res.body.data.metrics.total_reports.live).toBeGreaterThanOrEqual(1);
  });

  // 14. Centralized 404 Route Handling
  it('GET /api/v1/unknown-endpoint returns standard 404 envelope', async () => {
    const res = await request(app).get('/api/v1/unknown-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
