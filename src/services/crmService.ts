// Thin compatibility bridge delegating CRM authentication & lead submission to the real server API (crmApi.ts).
// Hardcoded passwords, localStorage-only leads, and fake SEO/traffic stubs have been completely removed.

import { crmApi, CrmLead, PublicLeadPayload } from './crmApi';

export type { CrmLead };

export const crmService = {
  login(username: string, pass: string) {
    return crmApi.login(username, pass);
  },
  logout() {
    crmApi.logout();
  },
  isAuthenticated() {
    return crmApi.isAuthenticated();
  },
  getCurrentUser() {
    return crmApi.getCurrentUser();
  },
  submitLead(payload: PublicLeadPayload) {
    return crmApi.submitPublicLead(payload);
  },
};
