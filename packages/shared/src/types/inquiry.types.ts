export type InquiryType = 'SALES' | 'SERVICE' | 'GENERAL' | 'QUOTE_REQUEST';
export type InquiryStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface InquirySubmitRequest {
  type: InquiryType;
  productId?: number;
  serviceId?: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  country?: string;
  message: string;
}

export interface Inquiry {
  id: number;
  type: InquiryType;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  country: string | null;
  message: string;
  status: InquiryStatus;
  priority: number;
  createdAt: string;
}
