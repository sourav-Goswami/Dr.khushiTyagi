package com.mittimoney.platform.web;

import com.mittimoney.platform.application.PlatformStatsService;
import com.mittimoney.shared.audit.AuditEventRepository;
import com.mittimoney.shared.audit.AuditEventResponse;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.site.application.SiteContentService;
import com.mittimoney.site.domain.SiteContent;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PlatformController {

    private final PlatformStatsService statsService;
    private final SiteContentService siteContent;
    private final AuditEventRepository auditEventRepository;

    @GetMapping("/api/public/stats")
    public PlatformStatsService.PublicStats publicStats() {
        return statsService.publicStats();
    }

    @GetMapping("/api/public/company")
    public CompanyInfo company() {
        SiteContent.Company company = siteContent.current().company();
        return new CompanyInfo(company.name(), company.email(), company.phone(), company.address().en());
    }

    @GetMapping("/api/manage/overview")
    public PlatformStatsService.ManagerQueues managerOverview() {
        return statsService.managerQueues();
    }

    @GetMapping("/api/admin/overview")
    public PlatformStatsService.AdminOverview adminOverview() {
        return statsService.adminOverview();
    }

    @GetMapping("/api/admin/audit")
    public PageResponse<AuditEventResponse> audit(@RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "30") int size) {
        return PageResponse.of(auditEventRepository.findAllBy(PageRequests.newestFirst(page, size)), AuditEventResponse::from);
    }

    public record CompanyInfo(String name, String email, String phone, String address) {
    }
}
