import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../prisma.service';
import { CreateCollectionDto, UpdateCollectionDto } from './collections.dto';

@Injectable()
export class CollectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(userId: string) {
    return this.prisma.collection.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { documents: true } },
      },
    });
  }

  async create(userId: string, input: CreateCollectionDto) {
    const name = input.name.trim();
    const existing = await this.prisma.collection.findUnique({
      where: { userId_name: { userId, name } },
    });
    if (existing) {
      throw new ConflictException('A collection with this name already exists');
    }

    const collection = await this.prisma.collection.create({
      data: {
        userId,
        name,
        description: input.description?.trim(),
      },
      include: { _count: { select: { documents: true } } },
    });
    await this.audit.log(userId, 'collection.created', 'Collection', collection.id, { name });
    return collection;
  }

  async getById(userId: string, collectionId: string) {
    const collection = await this.prisma.collection.findFirst({
      where: { id: collectionId, userId },
      include: {
        documents: {
          orderBy: { addedAt: 'desc' },
          include: {
            document: true,
          },
        },
      },
    });
    if (!collection) {
      throw new NotFoundException('Collection not found');
    }
    return collection;
  }

  async update(userId: string, collectionId: string, input: UpdateCollectionDto) {
    const existing = await this.prisma.collection.findFirst({
      where: { id: collectionId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Collection not found');
    }

    const updated = await this.prisma.collection.update({
      where: { id: collectionId },
      data: {
        name: input.name !== undefined ? input.name.trim() : undefined,
        description: input.description !== undefined ? input.description.trim() : undefined,
      },
      include: { _count: { select: { documents: true } } },
    });
    await this.audit.log(userId, 'collection.updated', 'Collection', collectionId);
    return updated;
  }

  async remove(userId: string, collectionId: string) {
    const existing = await this.prisma.collection.findFirst({
      where: { id: collectionId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Collection not found');
    }

    await this.prisma.collection.delete({ where: { id: collectionId } });
    await this.audit.log(userId, 'collection.deleted', 'Collection', collectionId);
    return { success: true };
  }

  async addDocument(userId: string, collectionId: string, documentId: string) {
    const [collection, document] = await Promise.all([
      this.prisma.collection.findFirst({ where: { id: collectionId, userId } }),
      this.prisma.document.findFirst({ where: { id: documentId, userId } }),
    ]);
    if (!collection) throw new NotFoundException('Collection not found');
    if (!document) throw new NotFoundException('Document not found');

    await this.prisma.collectionDocument.upsert({
      where: { collectionId_documentId: { collectionId, documentId } },
      update: {},
      create: { collectionId, documentId },
    });
    await this.audit.log(userId, 'collection.document_added', 'Collection', collectionId, { documentId });
    return { success: true };
  }

  async removeDocument(userId: string, collectionId: string, documentId: string) {
    const collection = await this.prisma.collection.findFirst({
      where: { id: collectionId, userId },
    });
    if (!collection) throw new NotFoundException('Collection not found');

    await this.prisma.collectionDocument.deleteMany({
      where: { collectionId, documentId },
    });
    await this.audit.log(userId, 'collection.document_removed', 'Collection', collectionId, { documentId });
    return { success: true };
  }
}
