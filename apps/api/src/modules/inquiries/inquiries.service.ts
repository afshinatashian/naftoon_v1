import { prisma } from '../../config/database.js';
import { Errors } from '../../middleware/error.middleware.js';
import { sendEmail } from '../../shared/email.js';
import { logger } from '../../shared/logger.js';
import type {
  SubmitInquiryInput,
  UpdateInquiryStatusInput,
  AssignInquiryInput,
  ListInquiriesParams,
} from './inquiries.schema.js';

interface InquiryData {
  id: number;
  type: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  country: string | null;
  message: string;
  status: string;
  priority: number;
  internalNote: string | null;
  assignedTo: number | null;
  submittedBy: number | null;
  productId: number | null;
  serviceId: number | null;
  createdAt: Date;
  updatedAt: Date;
  // For email purposes only, not stored in DB
  productName?: string | null;
  serviceName?: string | null;
}

export async function submitInquiry(input: SubmitInquiryInput): Promise<InquiryData> {
  const inquiry = await prisma.inquiry.create({
    data: {
      type: input.type as any,
      name: input.name,
      email: input.email,
      phone: input.phone,
      company: input.company || null,
      country: input.country || null,
      message: input.message,
      status: 'NEW',
    },
  });

  // Attach form data for emails
  const inquiryWithFormData: InquiryData = {
    ...inquiry,
    productName: input.productName || null,
    serviceName: input.serviceName || null,
  };

  // Send email to user (confirmation)
  await sendUserConfirmationEmail(inquiryWithFormData).catch((err) => {
    logger.error('Failed to send user confirmation email:', err);
  });

  // Send email to admin (notification)
  await sendAdminNotificationEmail(inquiryWithFormData).catch((err) => {
    logger.error('Failed to send admin notification email:', err);
  });

  return inquiryWithFormData;
}

export async function listInquiries(params: ListInquiriesParams): Promise<{ data: InquiryData[]; meta: any }> {
  const page = params.page || 1;
  const limit = params.limit || 25;
  const sortBy = (params as any).sortBy || 'createdAt';
  const order = (params as any).order || 'desc';

  const where: any = {};
  if (params.type) where.type = params.type;
  if (params.status) where.status = params.status;
  if (params.assigneeId) where.assigneeId = params.assigneeId;

  if (params.dateFrom || params.dateTo) {
    where.createdAt = {};
    if (params.dateFrom) where.createdAt.gte = new Date(params.dateFrom);
    if (params.dateTo) where.createdAt.lte = new Date(params.dateTo);
  }

  const [inquiries, total] = await Promise.all([
    prisma.inquiry.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: order.toLowerCase() },
    }),
    prisma.inquiry.count({ where }),
  ]);

  return {
    data: inquiries,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getInquiryById(id: number): Promise<InquiryData> {
  const inquiry = await prisma.inquiry.findUnique({
    where: { id },
  });

  if (!inquiry) {
    throw Errors.notFound('Inquiry not found');
  }

  return inquiry;
}

export async function updateInquiryStatus(
  id: number,
  input: UpdateInquiryStatusInput
): Promise<InquiryData> {
  const inquiry = await getInquiryById(id);

  const updated = await prisma.inquiry.update({
    where: { id },
    data: {
      status: input.status as any,
      internalNote: input.internalNote !== undefined ? input.internalNote : inquiry.internalNote,
    },
  });

  // Send status change email to user
  await sendStatusChangeEmail(updated).catch((err) => {
    logger.error('Failed to send status change email:', err);
  });

  return updated;
}

export async function assignInquiry(id: number, input: AssignInquiryInput): Promise<InquiryData> {
  // Verify assignee exists and is admin
  const assignee = await prisma.user.findUnique({
    where: { id: input.assigneeId },
  });

  if (!assignee) {
    throw Errors.notFound('User not found');
  }

  const updated = await prisma.inquiry.update({
    where: { id },
    data: {
      assignedTo: input.assigneeId,
    },
  });

  return updated;
}

// ============================================================
// EMAIL HELPERS
// ============================================================

async function sendUserConfirmationEmail(inquiry: InquiryData): Promise<void> {
  const subject = `We received your inquiry - ${inquiry.type}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Thank you for contacting us, ${inquiry.name}!</h2>
      <p>We have received your ${inquiry.type.toLowerCase()} inquiry and will review it shortly.</p>

      <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p><strong>Inquiry Details:</strong></p>
        <ul style="list-style: none; padding: 0;">
          <li>Type: ${inquiry.type}</li>
          <li>Email: ${inquiry.email}</li>
          <li>Phone: ${inquiry.phone}</li>
          ${inquiry.company ? `<li>Company: ${inquiry.company}</li>` : ''}
          ${inquiry.country ? `<li>Country: ${inquiry.country}</li>` : ''}
          ${inquiry.productName ? `<li>Product: ${inquiry.productName}</li>` : ''}
          ${inquiry.serviceName ? `<li>Service: ${inquiry.serviceName}</li>` : ''}
        </ul>
      </div>

      <p>Our team will get back to you within 24 business hours.</p>
      <p>Best regards,<br/>Naftoon Team</p>
    </div>
  `;

  await sendEmail({
    to: inquiry.email,
    subject,
    html,
  });
}

async function sendAdminNotificationEmail(inquiry: InquiryData): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@naftoon.com';
  const subject = `New Inquiry: ${inquiry.type} from ${inquiry.name}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>New Inquiry Received</h2>
      <p><strong>Type:</strong> ${inquiry.type}</p>
      <p><strong>From:</strong> ${inquiry.name} (${inquiry.email})</p>
      <p><strong>Phone:</strong> ${inquiry.phone}</p>
      ${inquiry.company ? `<p><strong>Company:</strong> ${inquiry.company}</p>` : ''}
      ${inquiry.country ? `<p><strong>Country:</strong> ${inquiry.country}</p>` : ''}
      ${inquiry.productName ? `<p><strong>Product:</strong> ${inquiry.productName}</p>` : ''}
      ${inquiry.serviceName ? `<p><strong>Service:</strong> ${inquiry.serviceName}</p>` : ''}

      <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p><strong>Message:</strong></p>
        <p>${inquiry.message.replace(/\n/g, '<br>')}</p>
      </div>

      <p style="color: #666; font-size: 12px;">
        Log in to the admin panel to view and manage this inquiry.
      </p>
    </div>
  `;

  await sendEmail({
    to: adminEmail,
    subject,
    html,
  });
}

async function sendStatusChangeEmail(inquiry: InquiryData): Promise<void> {
  const statusLabels: Record<string, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
  };

  const subject = `Inquiry Status Update - ${statusLabels[inquiry.status]}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Your Inquiry Status Has Been Updated</h2>
      <p>Hi ${inquiry.name},</p>
      <p>The status of your inquiry has been updated to <strong>${statusLabels[inquiry.status]}</strong>.</p>
      <p>We appreciate your patience and will continue to work on resolving your inquiry.</p>
      <p>Best regards,<br/>Naftoon Team</p>
    </div>
  `;

  await sendEmail({
    to: inquiry.email,
    subject,
    html,
  });
}
