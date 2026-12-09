import {inject, Injectable} from '@angular/core';
import {SigridApiError} from '../models/sigrid-api-message';
import {SigridApiTransport} from './sigrid-api-transport';
import {OpenSourceHealthResponse} from '../models/open-source-health-dependency';
import {SecurityFindingResponse} from '../models/security-finding';
import {RefactoringCategory} from '../models/refactoring-category';
import {RefactoringCandidatesResponse} from '../models/refactoring-candidate';
import {ArchitectureGraphResponse} from '../models/architecture-finding';
import {FindingRequest} from '../models/finding-request';

@Injectable({
  providedIn: 'root',
})
export class SigridApi {
  private transport = inject(SigridApiTransport);

  getOpenSourceHealthFindings() {
    return this.transport.request<OpenSourceHealthResponse>({method: 'GET', path: ['osh-findings']});
  }

  getSecurityFindings() {
    return this.transport.request<SecurityFindingResponse[]>({method: 'GET', path: ['security-findings']});
  }

  getArchitectureGraph() {
    return this.transport.request<ArchitectureGraphResponse>({method: 'GET', path: ['architecture-quality', 'raw']});
  }

  getRefactoringCandidates(category: RefactoringCategory) {
    return this.transport.request<RefactoringCandidatesResponse>({method: 'GET', path: ['refactoring-candidates', category]});
  }

  async getAllRefactoringCandidates() {
    const categories = Object.values(RefactoringCategory);
    const responses = await Promise.all(categories.map((category) => this.getRefactoringCandidates(category)));

    return Object.fromEntries(
      categories.map((category, i) => [category, responses[i]])
    ) as Record<string, RefactoringCandidatesResponse>;
  }

  editFinding(findingId: string, request: FindingRequest) {
    return this.transport.request<void>({method: 'PATCH', path: ['findings', findingId], body: request});
  }

  /** Only an explicit viewer or a 403 (no role on the system) is read-only; other failures stay editable as the backend enforces it anyway. */
  async canEditFindings(): Promise<boolean> {
    try {
      const capabilities = await this.transport.request<{role?: string}>({method: 'GET', path: ['user-capabilities']});
      return capabilities?.role?.toUpperCase() !== 'VIEWER';
    } catch (error) {
      return !(error instanceof SigridApiError && error.status === 403);
    }
  }
}
