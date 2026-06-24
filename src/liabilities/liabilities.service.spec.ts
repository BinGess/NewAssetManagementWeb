import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { LiabilitiesService } from "./liabilities.service";

describe("LiabilitiesService", () => {
  const prisma: any = {
    liabilityType: { findFirst: jest.fn(), findMany: jest.fn() },
    person: { findFirst: jest.fn() },
    liability: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  let service: LiabilitiesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LiabilitiesService(prisma as never);
  });

  it("lists only active liabilities owned by the authenticated user", async () => {
    prisma.liability.findMany.mockResolvedValue([]);

    await service.findAll("user-1");

    expect(prisma.liability.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", deletedAt: null },
      }),
    );
  });

  it("lists only active liability types owned by the authenticated user", async () => {
    prisma.liabilityType.findMany.mockResolvedValue([]);

    await service.findTypes("user-1");

    expect(prisma.liabilityType.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1", enabled: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  });

  it("creates a liability only with a type owned by the same user", async () => {
    prisma.liabilityType.findFirst.mockResolvedValue({ id: "type-1" });
    prisma.liability.create.mockResolvedValue({ id: "liability-1" });

    await service.create("user-1", {
      name: "房贷",
      typeId: "type-1",
      amount: "500000.0000",
      currency: "CNY",
    });

    expect(prisma.liabilityType.findFirst).toHaveBeenCalledWith({
      where: { id: "type-1", userId: "user-1", deletedAt: null },
      select: { id: true },
    });
    expect(prisma.liability.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        name: "房贷",
        amount: "500000.0000",
      }),
    });
  });

  it("rejects a liability linked to another user's person", async () => {
    prisma.liabilityType.findFirst.mockResolvedValue({ id: "type-1" });
    prisma.person.findFirst.mockResolvedValue(null);

    await expect(
      service.create("user-1", {
        name: "借款",
        typeId: "type-1",
        amount: "100.0000",
        currency: "CNY",
        personId: "person-from-user-2",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("does not reveal a liability belonging to another user", async () => {
    prisma.liability.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne("user-1", "liability-from-user-2"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects an update based on an outdated version", async () => {
    prisma.liability.findFirst.mockResolvedValue({
      id: "liability-1",
      amount: "100.0000",
      version: 2,
    });

    await expect(
      service.update("user-1", "liability-1", {
        version: 1,
        amount: "200.0000",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
