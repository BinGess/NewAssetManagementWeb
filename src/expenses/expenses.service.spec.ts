import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { ExpensesService } from "./expenses.service";

describe("ExpensesService", () => {
  const prisma: any = {
    person: { findFirst: jest.fn() },
    expense: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  let service: ExpensesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ExpensesService(prisma as never);
  });

  it("lists only active expenses owned by the authenticated user", async () => {
    prisma.expense.findMany.mockResolvedValue([]);

    await service.findAll("user-1");

    expect(prisma.expense.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", deletedAt: null },
      }),
    );
  });

  it("creates an expense only for a person owned by the same user", async () => {
    prisma.person.findFirst.mockResolvedValue({ id: "person-1" });
    prisma.expense.create.mockResolvedValue({ id: "expense-1" });

    await service.create("user-1", {
      name: "生活费",
      amount: "3000.0000",
      cycle: "MONTHLY",
      personId: "person-1",
      date: "2026-06-23",
    });

    expect(prisma.person.findFirst).toHaveBeenCalledWith({
      where: { id: "person-1", userId: "user-1", deletedAt: null },
      select: { id: true },
    });
    expect(prisma.expense.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        name: "生活费",
        amount: "3000.0000",
      }),
    });
  });

  it("rejects an expense linked to another user's person", async () => {
    prisma.person.findFirst.mockResolvedValue(null);

    await expect(
      service.create("user-1", {
        name: "生活费",
        amount: "3000.0000",
        cycle: "MONTHLY",
        personId: "person-from-user-2",
        date: "2026-06-23",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("does not reveal an expense belonging to another user", async () => {
    prisma.expense.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne("user-1", "expense-from-user-2"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects an update based on an outdated version", async () => {
    prisma.expense.findFirst.mockResolvedValue({ id: "expense-1", version: 2 });

    await expect(
      service.update("user-1", "expense-1", {
        version: 1,
        amount: "2000.0000",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
