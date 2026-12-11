-- Per-option "middle name is Father's / Husband's name" tick.
-- NULL = report saved before this existed -> generators keep using the old single
-- is_middle_name_father_husband rule, so old reports do not change.
alter table public.complete_baby_blueprint_reports
  add column if not exists option1_middle_is_father boolean,
  add column if not exists option2_middle_is_father boolean;

alter table public.name_correction_reports
  add column if not exists option1_middle_is_father boolean,
  add column if not exists option2_middle_is_father boolean;
