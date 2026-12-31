import type * as C from '@ezitutor/contracts';
import { ApiError, Http, type ApiClientOptions } from './http.js';

export { ApiError, type ApiClientOptions, type SessionStore } from './http.js';

/** Anything fetch can send as a file: a browser File, or a Blob from a phone's file URI. */
export type Uploadable = Blob;

export function createApiClient(options: ApiClientOptions) {
  const http = new Http(options);
  const get = <T>(path: string, query?: object) =>
    http.request<T>('GET', path, { query: query as Record<string, string> | undefined });
  const post = <T>(path: string, body: unknown = {}) => http.request<T>('POST', path, { body });
  const patch = <T>(path: string, body: unknown) => http.request<T>('PATCH', path, { body });
  const put = <T>(path: string, body: unknown = {}) => http.request<T>('PUT', path, { body });
  const del = <T>(path: string) => http.request<T>('DELETE', path);
  const open = <T>(path: string, body: unknown) =>
    http.request<T>('POST', path, { body, anonymous: true });
  const id = encodeURIComponent;
  const login = async (path: string, body: unknown) =>
    http.startSession(await open<C.AuthResult>(path, body));

  return {
    session: {
      /** Call once when the app opens. Gives the user, or null for a visitor. */
      restore: async (): Promise<C.Me | null> => (await http.refresh())?.user ?? null,
      onEnd: (listener: () => void) => http.onSessionEnd(listener),
    },

    auth: {
      register: (body: C.RegisterInput) => login('/auth/register', body),
      login: (body: C.LoginInput) => login('/auth/login', body),
      requestOtp: (body: C.OtpRequestInput) => open<C.Ok>('/auth/otp/request', body),
      verifyOtp: (body: C.OtpVerifyInput) => login('/auth/otp/verify', body),
      forgotPassword: (body: C.ForgotPasswordInput) => open<C.Ok>('/auth/password/forgot', body),
      resetPassword: (body: C.ResetPasswordInput) => open<C.Ok>('/auth/password/reset', body),
      sendPhoneCode: () => post<C.Ok>('/auth/phone/send-code'),
      verifyPhone: (body: C.VerifyCodeInput) => post<C.Me>('/auth/phone/verify', body),
      sendEmailCode: () => post<C.Ok>('/auth/email/send-code'),
      verifyEmail: (body: C.VerifyCodeInput) => post<C.Me>('/auth/email/verify', body),
      logout: async (everywhere = false) => {
        try {
          await post<C.Ok>(everywhere ? '/auth/logout-all' : '/auth/logout');
        } finally {
          await http.endSession();
        }
      },
    },

    me: {
      get: () => get<C.Me>('/me'),
      update: (body: C.UpdateMeInput) => patch<C.Me>('/me', body),
      remove: async () => {
        await del<C.Ok>('/me');
        await http.endSession();
      },
    },

    catalog: {
      cities: () => get<C.CatalogItem[]>('/catalog/cities'),
      areas: (city?: string) => get<C.Area[]>('/catalog/areas', { city }),
      subjects: () => get<C.CatalogItem[]>('/catalog/subjects'),
      classLevels: () => get<C.CatalogItem[]>('/catalog/class-levels'),
      languages: () => get<C.CatalogItem[]>('/catalog/languages'),
    },

    tutors: {
      search: (query: C.TutorSearchInput) => get<C.Paged<C.TutorCard>>('/tutors', query),
      bySlug: (slug: string) => get<C.PublicTutor>(`/tutors/${id(slug)}`),
      report: (tutorId: string, body: C.CreateReportInput) =>
        post<C.Ok>(`/tutors/${id(tutorId)}/reports`, body),
    },

    contactMessages: {
      send: (body: C.ContactMessageInput) => open<C.Ok>('/contact-messages', body),
    },

    files: {
      /** Asks for a URL, sends the file straight to storage, then has it checked. Gives the file id. */
      upload: async (purpose: C.FilePurpose, file: Uploadable): Promise<string> => {
        const target = await post<C.UploadUrlResult>('/files/upload-url', {
          purpose,
          mime: file.type,
          size: file.size,
        });
        const send = options.fetch ?? fetch;
        const res = await send(target.uploadUrl, {
          method: 'PUT',
          headers: target.headers,
          body: file,
        }).catch(() => null);
        if (!res?.ok) throw new ApiError('NETWORK', res?.status ?? 0, 'The file was not uploaded');
        await post<C.Ok>(`/files/${target.fileId}/complete`);
        return target.fileId;
      },
    },

    tutor: {
      profile: () => get<C.OwnTutorProfile>('/tutor/profile'),
      update: (body: C.UpdateTutorProfileInput) => patch<C.OwnTutorProfile>('/tutor/profile', body),
      setOfferings: (body: C.SetOfferingsInput) =>
        put<C.OwnTutorProfile>('/tutor/profile/offerings', body),
      setAvailability: (body: C.SetAvailabilityInput) =>
        put<C.OwnTutorProfile>('/tutor/profile/availability', body),
      setLanguages: (body: C.SetLanguagesInput) =>
        put<C.OwnTutorProfile>('/tutor/profile/languages', body),
      submit: () => post<C.OwnTutorProfile>('/tutor/profile/submit'),
      private: () => get<C.TutorPrivate>('/tutor/private'),
      updatePrivate: (body: C.UpdateTutorPrivateInput) =>
        patch<C.TutorPrivate>('/tutor/private', body),
      documents: () => get<C.TutorDocument[]>('/tutor/documents'),
      addDocument: (body: C.CreateDocumentInput) =>
        post<C.TutorDocument[]>('/tutor/documents', body),
      removeDocument: (docId: string) => del<C.TutorDocument[]>(`/tutor/documents/${id(docId)}`),
      requests: (query: C.RequestListQuery = {}) =>
        get<C.Paged<C.TutorRequest>>('/tutor/requests', query),
      accept: (reqId: string) => post<C.TutorRequest>(`/tutor/requests/${id(reqId)}/accept`),
      decline: (reqId: string) => post<C.TutorRequest>(`/tutor/requests/${id(reqId)}/decline`),
    },

    parent: {
      settings: () => get<C.ParentSettings>('/parent/settings'),
      updateSettings: (body: C.ParentSettings) => patch<C.ParentSettings>('/parent/settings', body),
      saved: (query: { page?: number; pageSize?: number } = {}) =>
        get<C.Paged<C.TutorCard>>('/parent/saved-tutors', query),
      save: (tutorId: string) => put<C.Ok>(`/parent/saved-tutors/${id(tutorId)}`),
      unsave: (tutorId: string) => del<C.Ok>(`/parent/saved-tutors/${id(tutorId)}`),
      requests: (query: C.RequestListQuery = {}) =>
        get<C.Paged<C.ParentRequest>>('/parent/requests', query),
      createRequest: (body: C.CreateContactRequestInput) =>
        post<C.ParentRequest>('/parent/requests', body),
      setSharing: (reqId: string, shareContact: boolean | null) =>
        patch<C.ParentRequest>(`/parent/requests/${id(reqId)}/contact-sharing`, { shareContact }),
      cancelRequest: (reqId: string) =>
        post<C.ParentRequest>(`/parent/requests/${id(reqId)}/cancel`),
    },

    admin: {
      stats: () => get<C.AdminStats>('/admin/stats'),
      tutors: (query: C.AdminTutorQuery) => get<C.Paged<C.AdminTutorRow>>('/admin/tutors', query),
      tutor: (tutorId: string) => get<C.AdminTutorDetail>(`/admin/tutors/${id(tutorId)}`),
      approve: (tutorId: string, revision: string) =>
        post<C.AdminTutorDetail>(`/admin/tutors/${id(tutorId)}/approve`, { revision }),
      reject: (tutorId: string, reason: string) =>
        post<C.AdminTutorDetail>(`/admin/tutors/${id(tutorId)}/reject`, { reason }),
      suspend: (tutorId: string, reason: string) =>
        post<C.AdminTutorDetail>(`/admin/tutors/${id(tutorId)}/suspend`, { reason }),
      verify: (tutorId: string) => post<C.AdminTutorDetail>(`/admin/tutors/${id(tutorId)}/verify`),
      unverify: (tutorId: string) =>
        post<C.AdminTutorDetail>(`/admin/tutors/${id(tutorId)}/unverify`),
      documentUrl: (docId: string) => get<C.DocumentUrl>(`/admin/documents/${id(docId)}/url`),
      approveDocument: (docId: string) =>
        post<C.AdminTutorDetail>(`/admin/documents/${id(docId)}/approve`),
      rejectDocument: (docId: string, reason: string) =>
        post<C.AdminTutorDetail>(`/admin/documents/${id(docId)}/reject`, { reason }),
      reports: (query: C.AdminReportQuery) => get<C.Paged<C.AdminReport>>('/admin/reports', query),
      updateReport: (reportId: string, body: C.UpdateReportInput) =>
        patch<C.Ok>(`/admin/reports/${id(reportId)}`, body),
      users: (query: C.AdminUserQuery) => get<C.Paged<C.AdminUser>>('/admin/users', query),
      updateUser: (userId: string, body: C.UpdateUserStatusInput) =>
        patch<C.Ok>(`/admin/users/${id(userId)}/status`, body),
      messages: (query: { page?: number }) =>
        get<C.Paged<C.AdminMessage>>('/admin/contact-messages', query),
      updateMessage: (messageId: string, handled: boolean) =>
        patch<C.Ok>(`/admin/contact-messages/${id(messageId)}`, { handled }),
      auditLogs: (query: { page?: number }) => get<C.Paged<C.AuditLog>>('/admin/audit-logs', query),
      catalog: (type: C.CatalogType) => get<C.AdminCatalogItem[]>(`/admin/catalog/${type}`),
      createItem: (type: C.CatalogType, body: C.CreateCatalogItemInput) =>
        post<C.AdminCatalogItem>(`/admin/catalog/${type}`, body),
      updateItem: (type: C.CatalogType, itemId: string, body: C.UpdateCatalogItemInput) =>
        patch<C.AdminCatalogItem>(`/admin/catalog/${type}/${id(itemId)}`, body),
      removeItem: (type: C.CatalogType, itemId: string) =>
        del<C.Ok>(`/admin/catalog/${type}/${id(itemId)}`),
    },
  };
}
export type ApiClient = ReturnType<typeof createApiClient>;
