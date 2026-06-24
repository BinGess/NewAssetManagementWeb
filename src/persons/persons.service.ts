import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

export interface CreatePersonInput {
  name: string;
  enabled?: boolean;
}

export interface UpdatePersonInput extends Partial<CreatePersonInput> {
  version: number;
}

@Injectable()
export class PersonsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string): Promise<unknown[]> {
    return this.prisma.person.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }],
    });
  }

  async create(userId: string, input: CreatePersonInput): Promise<unknown> {
    return this.prisma.person.create({
      data: {
        userId,
        name: input.name.trim(),
        ...(input.enabled !== undefined && { enabled: input.enabled }),
      },
    });
  }

  async findOne(userId: string, id: string): Promise<any> {
    const person = await this.prisma.person.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!person) {
      throw new NotFoundException("Person not found");
    }
    return person;
  }

  async update(
    userId: string,
    id: string,
    input: UpdatePersonInput,
  ): Promise<unknown> {
    const current = await this.findOne(userId, id);
    if (current.version !== input.version) {
      throw new ConflictException({
        message: "Person was changed on another device",
        currentVersion: current.version,
      });
    }

    const result = await this.prisma.person.updateMany({
      where: { id, userId, version: input.version, deletedAt: null },
      data: {
        ...(input.name !== undefined && { name: input.name.trim() }),
        ...(input.enabled !== undefined && { enabled: input.enabled }),
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new ConflictException("Person was changed on another device");
    }

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.person.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new NotFoundException("Person not found");
    }
  }
}
