import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

export interface CreateAssetInput {
  name: string;
  typeId: string;
  amount: string;
  currency: string;
  valuationDate: string;
  annualRate?: string;
  startDate?: string;
  notes?: string;
  personId?: string;
}

export interface UpdateAssetInput extends Partial<CreateAssetInput> {
  version: number;
}

@Injectable()
export class AssetsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string): Promise<unknown[]> {
    return this.prisma.asset.findMany({
      where: { userId, deletedAt: null },
      include: { type: true, person: true },
      orderBy: [{ valuationDate: "desc" }, { createdAt: "desc" }],
    });
  }

  async findTypes(userId: string): Promise<unknown[]> {
    return this.prisma.assetType.findMany({
      where: { userId, enabled: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }

  async create(userId: string, input: CreateAssetInput): Promise<unknown> {
    await this.assertTypeOwnership(userId, input.typeId);
    if (input.personId) {
      await this.assertPersonOwnership(userId, input.personId);
    }

    return this.prisma.asset.create({
      data: {
        userId,
        name: input.name.trim(),
        typeId: input.typeId,
        amount: input.amount,
        currency: input.currency.toUpperCase(),
        valuationDate: this.toDate(input.valuationDate),
        annualRate: input.annualRate,
        startDate: input.startDate ? this.toDate(input.startDate) : undefined,
        notes: input.notes?.trim() || null,
        personId: input.personId,
      },
    });
  }

  async findOne(userId: string, id: string): Promise<any> {
    const asset = await this.prisma.asset.findFirst({
      where: { id, userId, deletedAt: null },
      include: { type: true, person: true, holdings: true },
    });
    if (!asset) {
      throw new NotFoundException("Asset not found");
    }
    return asset;
  }

  async update(
    userId: string,
    id: string,
    input: UpdateAssetInput,
  ): Promise<unknown> {
    const current = await this.findOne(userId, id);
    if (current.version !== input.version) {
      throw new ConflictException({
        message: "Asset was changed on another device",
        currentVersion: current.version,
      });
    }
    if (input.typeId) {
      await this.assertTypeOwnership(userId, input.typeId);
    }
    if (input.personId) {
      await this.assertPersonOwnership(userId, input.personId);
    }

    const { version: _version, ...changes } = input;
    const data = {
      ...(changes.name !== undefined && { name: changes.name.trim() }),
      ...(changes.typeId !== undefined && { typeId: changes.typeId }),
      ...(changes.amount !== undefined && { amount: changes.amount }),
      ...(changes.currency !== undefined && {
        currency: changes.currency.toUpperCase(),
      }),
      ...(changes.valuationDate !== undefined && {
        valuationDate: this.toDate(changes.valuationDate),
      }),
      ...(changes.annualRate !== undefined && {
        annualRate: changes.annualRate,
      }),
      ...(changes.startDate !== undefined && {
        startDate: this.toDate(changes.startDate),
      }),
      ...(changes.notes !== undefined && {
        notes: changes.notes.trim() || null,
      }),
      ...(changes.personId !== undefined && { personId: changes.personId }),
      version: { increment: 1 },
    };

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.asset.updateMany({
        where: { id, userId, version: input.version, deletedAt: null },
        data,
      });
      if (updated.count !== 1) {
        throw new ConflictException("Asset was changed on another device");
      }
      if (
        changes.amount !== undefined &&
        current.amount.toString() !== changes.amount
      ) {
        await tx.assetChange.create({
          data: {
            userId,
            assetId: id,
            beforeAmount: current.amount.toString(),
            afterAmount: changes.amount,
          },
        });
      }
    });

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.asset.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new NotFoundException("Asset not found");
    }
  }

  private async assertTypeOwnership(userId: string, typeId: string) {
    const type = await this.prisma.assetType.findFirst({
      where: { id: typeId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!type) {
      throw new BadRequestException(
        "Asset type does not belong to this account",
      );
    }
  }

  private async assertPersonOwnership(userId: string, personId: string) {
    const person = await this.prisma.person.findFirst({
      where: { id: personId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!person) {
      throw new BadRequestException("Person does not belong to this account");
    }
  }

  private toDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }
}
