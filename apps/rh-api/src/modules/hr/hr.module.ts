import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AutorisationService, EQUIPE_DE_L_ORGANIGRAMME, IdentiteModule, PermissionGuard } from '../identite';
import {
  GetEmployeeHandler,
  GetOrgChartHandler,
  ListDirectoryHandler,
  ListEmployeesHandler,
  ListLinkableUsersHandler,
  RegisterEmployeeUseCase,
  SetEmployeeStatusUseCase,
  UpdateEmployeeUseCase,
} from './application/employee-use-cases';
import {
  AddHolidayUseCase,
  AdjustBalanceUseCase,
  CancelLeaveUseCase,
  CreateLeaveTypeUseCase,
  DecideLeaveUseCase,
  GetLeaveBalanceHandler,
  GetLeaveRequestHandler,
  GetLeaveSettingsHandler,
  GetTeamCalendarHandler,
  ListAdjustmentsHandler,
  ListHolidaysHandler,
  ListLeaveRequestsHandler,
  ListLeaveTypesHandler,
  RemoveHolidayUseCase,
  RequestLeaveUseCase,
  UpdateLeaveSettingsUseCase,
  UpdateLeaveTypeUseCase,
} from './application/leave-use-cases';
import { DeclarePresenceUseCase, GetPresenceBoardHandler, RemovePresenceUseCase } from './application/presence-use-cases';
import { EMPLOYEE_REPOSITORY } from './domain/employee-repository';
import { LEAVE_ADJUSTMENT_REPOSITORY, LEAVE_CONFIG_REPOSITORY, LEAVE_REQUEST_REPOSITORY } from './domain/leave-repositories';
import { PRESENCE_REPOSITORY } from './domain/presence-repositories';
import { USER_DIRECTORY } from './domain/user-directory';
import { PrismaEmployeeRepository } from './infrastructure/prisma-employee.repository';
import { PrismaLeaveAdjustmentRepository, PrismaLeaveConfigRepository, PrismaLeaveRequestRepository } from './infrastructure/prisma-leave.repositories';
import { PrismaPresenceRepository } from './infrastructure/prisma-presence.repository';
import { HttpUserDirectory } from './infrastructure/http-user-directory';
import { PrismaEquipe } from './infrastructure/prisma-equipe';
import { EmployeesController } from './presentation/employees.controller';
import { LeaveController } from './presentation/leave.controller';
import { PresencesController } from './presentation/presences.controller';

/** Composition root du module RH de l'API RH : annuaire, organigramme, absences et congés, présences (D191 : sans contrats ni parcours). */
@Module({
  imports: [AuditModule, IdentiteModule],
  controllers: [EmployeesController, LeaveController, PresencesController],
  providers: [
    RegisterEmployeeUseCase,
    UpdateEmployeeUseCase,
    SetEmployeeStatusUseCase,
    GetEmployeeHandler,
    ListEmployeesHandler,
    ListDirectoryHandler,
    GetOrgChartHandler,
    ListLinkableUsersHandler,
    RequestLeaveUseCase,
    DecideLeaveUseCase,
    CancelLeaveUseCase,
    GetLeaveRequestHandler,
    ListLeaveRequestsHandler,
    GetLeaveBalanceHandler,
    GetTeamCalendarHandler,
    ListLeaveTypesHandler,
    CreateLeaveTypeUseCase,
    UpdateLeaveTypeUseCase,
    GetLeaveSettingsHandler,
    UpdateLeaveSettingsUseCase,
    ListHolidaysHandler,
    AddHolidayUseCase,
    RemoveHolidayUseCase,
    AdjustBalanceUseCase,
    ListAdjustmentsHandler,
    DeclarePresenceUseCase,
    RemovePresenceUseCase,
    GetPresenceBoardHandler,
    { provide: EMPLOYEE_REPOSITORY, useClass: PrismaEmployeeRepository },
    { provide: LEAVE_REQUEST_REPOSITORY, useClass: PrismaLeaveRequestRepository },
    { provide: LEAVE_CONFIG_REPOSITORY, useClass: PrismaLeaveConfigRepository },
    { provide: LEAVE_ADJUSTMENT_REPOSITORY, useClass: PrismaLeaveAdjustmentRepository },
    { provide: PRESENCE_REPOSITORY, useClass: PrismaPresenceRepository },
    { provide: USER_DIRECTORY, useClass: HttpUserDirectory },
    { provide: EQUIPE_DE_L_ORGANIGRAMME, useClass: PrismaEquipe },
    // Droits de la requête : déclarés ici pour être résolus dans le contexte du module (équipe de l'organigramme, journal RH).
    AutorisationService,
    PermissionGuard,
  ],
})
export class HrModule {}
