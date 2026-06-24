import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

export interface CreateLiabilityInput {
  name: string;
  typeId: string;
  amount: string;
  interestRate?: string;
  dueDate?: string;
  currency: string;
  notes?: string;
  personId?: string;
}

export interface UpdateLiabilityInput extends Partial<CreateLiabilityInput> {
  version: number;
}

@Injectable()
export class LiabilitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string): Promise<unknown[]> {
    return this.prisma.liability.findMany({
      where: { userId, deletedAt: null },
      include: { type: true, person: true },
      orderBy: [{ createdAt: "desc" }],
    });
  }

  async findTypes(userId: string): Promise<unknown[]> {
    return this.prisma.liabilityType.findMany({
      where: { userId, enabled: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }

  async create(
    userId: string,
    input: CreateLiabilityInput,
  ): Promise<unknown> {
    await this.assertTypeOwnership(userId, input.typeId);
    if (input.personId) {
      await this.assertPersonOwnership(userId, input.personId);
    }

    return this.prisma.liability.create({
      data: {
        userId,
        name: input.name.trim(),
        typeId: input.typeId,
        amount: input.amount,
        interestRate: input.interestRate,
        dueDate: input.dueDate ? this.toDate(input.dueDate) : undefined,
        currency: input.currency.toUpperCase(),
        notes: input.notes?.trim() || null,
        personId: input.personId,
      },
    });
  }

  async findOne(userId: string, id: string): Promise<any> {
    const liability = await this.prisma.liability.findFirst({
      where: { id, userId, deletedAt: null },
      include: { type: true, person: true },
    });
    if (!liability) {
      throw new NotFoundException("Liability not found");
    }
    return liability;
  }

  async update(
    userId: string,
    id: string,
    input: UpdateLiabilityInput,
  ): Promise<unknown> {
    const current = await this.findOne(userId, id);
    if (current.version !== input.version) {
      throw new ConflictException({
        message: "Liability was changed on another device",
        currentVersion: current.version,
      });
    }
    if (input.typeId) {
      await this.assertTypeOwnership(userId, input.typeId);
    }
    if (input.personId) {
      await this.assertPersonOwnership(userId, input.personId);
    }

    const result = await this.prisma.liability.updateMany({
      where: { id, userId, version: input.version, deletedAt: null },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.typeId !== undefined && { typeId: input.typeId }),
        ...(input.amount !== undefined && { amount: input.amount }),
        ...(input.interestRate !== undefined && {
          interestRate: input.interestRate,
        }),
        ...(input.dueDate !== undefined && {
          dueDate: this.toDate(input.dueDate),
        }),
        ...(input.currency !== undefined && {
          currency: input.currency.toUpperCase(),
        }),
        ...(input.notes !== undefined && { notes: input.notes.trim() || null }),
        ...(input.personId !== undefined && { personId: input.personId }),
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new ConflictException("Liability was changed on another device");
    }

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.liability.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new NotFoundException("Liability not found");
    }
  }

  private async assertTypeOwnership(userId: string, typeId: string) {
    const type = await this.prisma.liabilityType.findFirst({
      where: { id: typeId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!type) {
      throw new BadRequestException(
        "Liability type does not belong to this account",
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
