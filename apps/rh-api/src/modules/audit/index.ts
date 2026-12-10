// API publique du module Audit : seul point d'entrée autorisé pour les autres modules.
export { AuditAction } from '@investally/audit';
export { AUDIT_RECORDER } from '@investally/audit';
export type { AuditRecorder, AuditRecord } from '@investally/audit';
export { AUDIT_READER, LOGIN_HISTORY_DEFAULT_LIMIT, LOGIN_HISTORY_MAX_LIMIT, LOGIN_HISTORY_WINDOW_DAYS } from '@investally/audit';
export type { AuditReader, LoginEvent, LoginHistoryPage } from '@investally/audit';
