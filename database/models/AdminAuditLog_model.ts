import { Document, Model, model, models, Schema } from "mongoose"

export interface IAdminAuditLog extends Document {
  actorClerkId: string
  actorEmail?: string
  actorRole: string
  action: string
  targetType: string
  targetId?: string
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

export type IAdminAuditLogModel = Model<IAdminAuditLog>

const AdminAuditLogSchema = new Schema<IAdminAuditLog, IAdminAuditLogModel>(
  {
    actorClerkId: { type: String, required: true, index: true },
    actorEmail: { type: String, trim: true, lowercase: true },
    actorRole: { type: String, required: true, index: true },
    action: { type: String, required: true, index: true },
    targetType: { type: String, required: true, index: true },
    targetId: { type: String, index: true },
    metadata: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
)

AdminAuditLogSchema.index({ createdAt: -1 })

export const AdminAuditLog =
  (models.AdminAuditLog as IAdminAuditLogModel) ||
  model<IAdminAuditLog, IAdminAuditLogModel>("AdminAuditLog", AdminAuditLogSchema)
