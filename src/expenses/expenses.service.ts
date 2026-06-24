import { ExpenseCycle } from "@prisma/client";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

export interface CreateExpenseInput {
  name: string;
  amount: string;
  cycle: ExpenseCycle | keyof typeof ExpenseCycle;
  personId: string;
  date: string;
  notes?: string;
}

export interface UpdateExpenseInput extends Partial<CreateExpenseInput> {
  version: number;
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string): Promise<unknown[]> {
    return this.prisma.expense.findMany({
      where: { userId, deletedAt: null },
      include: { person: true },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });
  }

  async create(userId: string, input: CreateExpenseInput): Promise<unknown> {
    await this.assertPersonOwnership(userId, input.personId);

    return this.prisma.expense.create({
      data: {
        userId,
        name: input.name.trim(),
        amount: input.amount,
        cycle: input.cycle as ExpenseCycle,
        personId: input.personId,
        date: this.toDate(input.date),
        notes: input.notes?.trim() || null,
      },
    });
  }

  async findOne(userId: string, id: string): Promise<any> {
    const expense = await this.prisma.expense.findFirst({
      where: { id, userId, deletedAt: null },
      include: { person: true },
    });
    if (!expense) {
      throw new NotFoundException("Expense not found");
    }
    return expense;
  }

  async update(
    userId: string,
    id: string,
    input: UpdateExpenseInput,
  ): Promise<unknown> {
    const current = await this.findOne(userId, id);
    if (current.version !== input.version) {
      throw new ConflictException({
        message: "Expense was changed on another device",
        currentVersion: current.version,
      });
    }
    if (input.personId) {
      await this.assertPersonOwnership(userId, input.personId);
    }

    const result = await this.prisma.expense.updateMany({
      where: { id, userId, version: input.version, deletedAt: null },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.amount !== undefined && { amount: input.amount }),
        ...(input.cycle !== undefined && { cycle: input.cycle as ExpenseCycle }),
        ...(input.personId !== undefined && { personId: input.personId }),
        ...(input.date !== undefined && { date: this.toDate(input.date) }),
        ...(input.notes !== undefined && { notes: input.notes.trim() || null }),
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new ConflictException("Expense was changed on another device");
    }

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.expense.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new NotFoundException("Expense not found");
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
