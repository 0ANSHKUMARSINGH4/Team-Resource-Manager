package com.teamresource.manager.workspace;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class WorkspaceIsolationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void newUserSeesZeroDataUntilInvitedByAdminAndCanChatInSlackGroups() throws Exception {
        // 1. Unauthenticated access to CRM data is blocked
        mockMvc.perform(get("/api/v1/employees"))
                .andExpect(status().isUnauthorized());

        // 2. Admin logs in and sees seeded TRM HQ data (7 employees)
        String adminToken = loginAndGetToken("admin@trm.com", "admin123");
        MvcResult adminWsResult = mockMvc.perform(get("/api/v1/workspaces")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("TRM HQ"))
                .andExpect(jsonPath("$[0].myRole").value("ADMIN"))
                .andReturn();
        long hqWorkspaceId = objectMapper.readTree(adminWsResult.getResponse().getContentAsString())
                .get(0).get("id").asLong();

        mockMvc.perform(get("/api/v1/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("X-Workspace-Id", hqWorkspaceId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(7)));

        // 3. Brand-new user registers -> has 0 workspaces and 0 CRM data until added by Admin
        String newUserEmail = "teammate.test@gmail.com";
        String userToken = registerAndGetToken(newUserEmail, "pass1234", "Teammate User");

        mockMvc.perform(get("/api/v1/workspaces")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/v1/employees")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));

        mockMvc.perform(get("/api/v1/projects")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/v1/finance/transactions")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/v1/finance/summary")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalIncome").value(0))
                .andExpect(jsonPath("$.monthlyCashFlow", hasSize(0)));

        mockMvc.perform(get("/api/v1/dashboard/overview")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEmployees").value(0));

        // Unassigned user cannot create workspaces
        mockMvc.perform(post("/api/v1/workspaces")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Rogue Team\"}"))
                .andExpect(status().isForbidden());

        // 4. New user cannot access TRM HQ before being added
        mockMvc.perform(get("/api/v1/employees")
                        .header("Authorization", "Bearer " + userToken)
                        .header("X-Workspace-Id", hqWorkspaceId))
                .andExpect(status().isForbidden());

        // 5. Admin adds new user to TRM HQ as MEMBER
        mockMvc.perform(post("/api/v1/workspaces/" + hqWorkspaceId + "/members")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","role":"MEMBER"}
                                """.formatted(newUserEmail)))
                .andExpect(status().isCreated());

        // 6. New user can now view TRM HQ employees
        mockMvc.perform(get("/api/v1/employees")
                        .header("Authorization", "Bearer " + userToken)
                        .header("X-Workspace-Id", hqWorkspaceId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(7)));

        // 7. MEMBER cannot invite members, mutate CRM, or create groups (Admin-only)
        mockMvc.perform(post("/api/v1/workspaces/" + hqWorkspaceId + "/members")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"other@gmail.com","role":"MEMBER"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/employees")
                        .header("Authorization", "Bearer " + userToken)
                        .header("X-Workspace-Id", hqWorkspaceId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Blocked","email":"blocked@trm.com","department":"Eng"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/workspaces/" + hqWorkspaceId + "/groups")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Blocked Squad","description":"Nope","isPrivate":false}
                                """))
                .andExpect(status().isForbidden());

        // 8. Admin creates a Slack group and both Member & Admin exchange messages
        MvcResult groupRes = mockMvc.perform(post("/api/v1/workspaces/" + hqWorkspaceId + "/groups")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Backend Squad","description":"Spring & Neon discussions","isPrivate":false}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("backend-squad"))
                .andExpect(jsonPath("$.isPrivate").value(false))
                .andReturn();

        long groupId = objectMapper.readTree(groupRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/v1/workspaces/" + hqWorkspaceId + "/groups/" + groupId + "/messages")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content":"Hey team, Slack-style group chat is live!"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.senderName").value("Teammate User"));

        mockMvc.perform(get("/api/v1/workspaces/" + hqWorkspaceId + "/groups/" + groupId + "/messages")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].content").value("Hey team, Slack-style group chat is live!"));

        // 9. Embedded-Tomcat servletPath regression check: JWT must still authenticate GET CRM & DELETE account endpoints
        RequestPostProcessor withServletPath = request -> {
            request.setServletPath(request.getRequestURI());
            return request;
        };

        mockMvc.perform(get("/api/v1/dashboard/overview")
                        .with(withServletPath)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/employees")
                        .with(withServletPath)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/projects")
                        .with(withServletPath)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/finance/summary")
                        .with(withServletPath)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/auth/account")
                        .with(withServletPath)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isNoContent());
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    private String registerAndGetToken(String email, String password, String fullName) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s","fullName":"%s"}
                                """.formatted(email, password, fullName)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
