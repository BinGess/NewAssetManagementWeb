import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

export interface CreateHoldingInput {
  name: string;
  price: string;
  quantity: string;
  notes?: string;
}

export interface UpdateHoldingInput extends Partial<CreateHoldingInput> {
  version: number;
}

@Injectable()
export class HoldingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, assetId: string): Promise<unknown[]> {
    await this.assertAssetOwnership(userId, assetId);

    return this.prisma.assetHolding.findMany({
      where: { userId, assetId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }],
    });
  }

  async create(
    userId: string,
    assetId: string,
    input: CreateHoldingInput,
  ): Promise<unknown> {
    await this.assertAssetOwnership(userId, assetId);

    return this.prisma.assetHolding.create({
      data: {
        userId,
        assetId,
        name: input.name.trim(),
        price: input.price,
        quantity: input.quantity,
        notes: input.notes?.trim() || null,
      },
    });
  }

  async findOne(userId: string, assetId: string, id: string): Promise<any> {
    const holding = await this.prisma.assetHolding.findFirst({
      where: { id, userId, assetId, deletedAt: null },
    });
    if (!holding) {
      throw new NotFoundException("Holding not found");
    }
    return holding;
  }

  async update(
    userId: string,
    assetId: string,
    id: string,
    input: UpdateHoldingInput,
  ): Promise<unknown> {
    await this.assertAssetOwnership(userId, assetId);
    const current = await this.findOne(userId, assetId, id);
    if (current.version !== input.version) {
      throw new ConflictException({
        message: "Holding was changed on another device",
        currentVersion: current.version,
      });
    }

    const result = await this.prisma.assetHolding.updateMany({
      where: { id, userId, assetId, version: input.version, deletedAt: null },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.price !== undefined && { price: input.price }),
        ...(input.quantity !== undefined && { quantity: input.quantity }),
        ...(input.notes !== undefined && { notes: input.notes.trim() || null }),
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new ConflictException("Holding was changed on another device");
    }

    return this.findOne(userId, assetId, id);
  }

  async remove(userId: string, assetId: string, id: string): Promise<void> {
    await this.assertAssetOwnership(userId, assetId);
    const result = await this.prisma.assetHolding.updateMany({
      where: { id, userId, assetId, deletedAt: null },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new NotFoundException("Holding not found");
    }
  }

  private async assertAssetOwnership(userId: string, assetId: string) {
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!asset) {
      throw new BadRequestException("Asset does not belong to this account");
    }
  }
}
