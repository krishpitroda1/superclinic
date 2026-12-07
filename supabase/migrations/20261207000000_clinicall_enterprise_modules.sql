-- ============================================================================
-- ENTERPRISE CLINIC MODULES MIGRATION (BRANCHES, LABS, REFERRALS, HR CASHBOOK)
-- ============================================================================

-- 1. MULTI-LOCATION CLINIC BRANCHES
CREATE TABLE IF NOT EXISTS public.clinic_branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    branch_name VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL DEFAULT 'Ahmedabad',
    address TEXT,
    phone VARCHAR(30) DEFAULT '+91-7016120398',
    is_main BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. LABORATORY TESTS CATALOG & DIAGNOSTIC ORDERS
CREATE TABLE IF NOT EXISTS public.lab_tests_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    test_code VARCHAR(50) NOT NULL,
    test_name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price_inr NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    turnaround_hours INT NOT NULL DEFAULT 24,
    sample_type VARCHAR(100) DEFAULT 'Blood',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.lab_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    patient_name VARCHAR(255) NOT NULL,
    patient_mrn VARCHAR(50) NOT NULL,
    test_id UUID REFERENCES public.lab_tests_catalog(id) ON DELETE SET NULL,
    test_name VARCHAR(255) NOT NULL,
    price_inr NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(40) NOT NULL DEFAULT 'sample_collected', -- 'ordered', 'sample_collected', 'report_ready'
    result_summary TEXT,
    ordered_by VARCHAR(255),
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. DOCTOR REFERRALS & COMMISSION LEDGER
CREATE TABLE IF NOT EXISTS public.doctor_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    referring_doctor_name VARCHAR(255) NOT NULL,
    referring_clinic VARCHAR(255),
    patient_name VARCHAR(255) NOT NULL,
    service_type VARCHAR(255) NOT NULL,
    billed_amount_inr NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    commission_percent NUMERIC(5,2) NOT NULL DEFAULT 15.00,
    commission_amount_inr NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payout_status VARCHAR(30) NOT NULL DEFAULT 'pending', -- 'pending' | 'paid'
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. HR STAFF ATTENDANCE & SALARY CASHBOOK
CREATE TABLE IF NOT EXISTS public.staff_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    staff_name VARCHAR(255) NOT NULL,
    role_title VARCHAR(100) NOT NULL,
    shift VARCHAR(50) NOT NULL DEFAULT 'Morning (9 AM - 5 PM)',
    attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'present', -- 'present' | 'half_day' | 'leave' | 'absent'
    monthly_salary_inr NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.salary_cashbook (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    staff_name VARCHAR(255) NOT NULL,
    entry_type VARCHAR(50) NOT NULL DEFAULT 'monthly_salary', -- 'monthly_salary' | 'advance' | 'bonus'
    amount_inr NUMERIC(12,2) NOT NULL,
    payment_mode VARCHAR(30) NOT NULL DEFAULT 'UPI',
    notes TEXT,
    paid_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. CONSULTATION VITALS & DURATION METADATA
ALTER TABLE public.prescriptions
ADD COLUMN IF NOT EXISTS consultation_duration_seconds INT DEFAULT 0;

-- Enable RLS
ALTER TABLE public.clinic_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_tests_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_cashbook ENABLE ROW LEVEL SECURITY;

-- Clinic-only RLS Policies
CREATE POLICY "Clinic staff access branches" ON public.clinic_branches FOR ALL
    USING (public.is_super_admin() OR (tenant_id = public.current_tenant_id() AND public.current_tenant_type() = 'clinic'));

CREATE POLICY "Clinic staff access lab catalog" ON public.lab_tests_catalog FOR ALL
    USING (public.is_super_admin() OR (tenant_id = public.current_tenant_id() AND public.current_tenant_type() = 'clinic'));

CREATE POLICY "Clinic staff access lab orders" ON public.lab_orders FOR ALL
    USING (public.is_super_admin() OR (tenant_id = public.current_tenant_id() AND public.current_tenant_type() = 'clinic'));

CREATE POLICY "Clinic staff access referrals" ON public.doctor_referrals FOR ALL
    USING (public.is_super_admin() OR (tenant_id = public.current_tenant_id() AND public.current_tenant_type() = 'clinic'));

CREATE POLICY "Clinic staff access attendance" ON public.staff_attendance FOR ALL
    USING (public.is_super_admin() OR (tenant_id = public.current_tenant_id() AND public.current_tenant_type() = 'clinic'));

CREATE POLICY "Clinic staff access cashbook" ON public.salary_cashbook FOR ALL
    USING (public.is_super_admin() OR (tenant_id = public.current_tenant_id() AND public.current_tenant_type() = 'clinic'));
