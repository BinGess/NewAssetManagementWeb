import { ConflictException, NotFoundException } from "@nestjs/common";
import { PersonsService } from "./persons.service";

describe("PersonsService", () => {
  const prisma: any = {
    person: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  let service: PersonsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PersonsService(prisma as never);
  });

  it("lists only active persons owned by the authenticated user", async () => {
    prisma.person.findMany.mockResolvedValue([]);

    await service.findAll("user-1");

    expect(prisma.person.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1", deletedAt: null },
      orderBy: [{ createdAt: "asc" }],
    });
  });

  it("creates a person under the authenticated user", async () => {
    prisma.person.create.mockResolvedValue({ id: "person-1" });

    await service.create("user-1", { name: " Alice " });

    expect(prisma.person.create).toHaveBeenCalledWith({
      data: { userId: "user-1", name: "Alice" },
    });
  });

  it("does not reveal a person belonging to another user", async () => {
    prisma.person.findFirst.mockResolvedValue(null);

    await expect(service.findOne("user-1", "person-from-user-2")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("rejects an update based on an outdated version", async () => {
    prisma.person.findFirst.mockResolvedValue({ id: "person-1", version: 2 });

    await expect(
      service.update("user-1", "person-1", { version: 1, name: "Alice" }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.person.updateMany).not.toHaveBeenCalled();
  });

  it("soft deletes only an active person owned by the authenticated user", async () => {
    prisma.person.updateMany.mockResolvedValue({ count: 1 });

    await service.remove("user-1", "person-1");

    expect(prisma.person.updateMany).toHaveBeenCalledWith({
      where: { id: "person-1", userId: "user-1", deletedAt: null },
      data: { deletedAt: expect.any(Date), version: { increment: 1 } },
    });
  });
});
