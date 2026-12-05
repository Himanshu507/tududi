const request = require('supertest');
const app = require('../../app');
const { Task, Project, Permission } = require('../../models');
const {
    createTestUser,
    acceptAllInvitations,
} = require('../helpers/testUtils');
const { serializeTask } = require('../../modules/tasks/core/serializers');

describe('Tasks Permissions', () => {
    let user, otherUser, agent;

    beforeEach(async () => {
        user = await createTestUser({
            email: `user_${Date.now()}@example.com`,
        });
        otherUser = await createTestUser({
            email: `other_${Date.now()}@example.com`,
        });

        agent = request.agent(app);
        await agent
            .post('/api/login')
            .send({ email: user.email, password: 'password123' });
    });

    it('GET /api/task/:id should return 404 (routes are keyed by uid)', async () => {
        const otherTask = await Task.create({
            name: 'Other Task',
            user_id: otherUser.id,
        });

        const res = await agent.get(`/api/task/${otherTask.id}`);
        expect(res.status).toBe(404);
        expect(res.body.error).toBe('Task not found.');
    });

    it("GET /api/task/:uid should return 403 for other user's task", async () => {
        const otherTask = await Task.create({
            name: 'Other Task',
            user_id: otherUser.id,
        });

        const res = await agent.get(`/api/task/${otherTask.uid}`);
        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden');
    });

    it("PATCH /api/task/:id (status) should return 403 for other user's task", async () => {
        const otherTask = await Task.create({
            name: 'Other Task',
            user_id: otherUser.id,
            status: 0,
        });

        const res = await agent
            .patch(`/api/task/${otherTask.uid}`)
            .send({ status: 2 });
        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden');
    });

    it("PATCH /api/task/:id (today) should return 403 for other user's task", async () => {
        const otherTask = await Task.create({
            name: 'Other Task',
            user_id: otherUser.id,
            today: false,
        });

        const res = await agent
            .patch(`/api/task/${otherTask.uid}`)
            .send({ today: true });
        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden');
    });

    it("POST /api/task should return 403 when assigning to other user's project", async () => {
        const otherProject = await Project.create({
            name: 'Other Project',
            user_id: otherUser.id,
        });

        const res = await agent
            .post('/api/task')
            .send({ name: 'My Task', project_id: otherProject.id });
        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden');
    });

    it("PATCH /api/task/:id should return 403 when reassigning to other user's project", async () => {
        const myTask = await Task.create({ name: 'My Task', user_id: user.id });
        const otherProject = await Project.create({
            name: 'Other Project',
            user_id: otherUser.id,
        });

        const res = await agent
            .patch(`/api/task/${myTask.uid}`)
            .send({ project_id: otherProject.id });
        expect(res.status).toBe(403);
        expect(res.body.error).toBe('Forbidden');
    });

    it("GET /api/tasks/metrics should not include another user's projectless in-progress task", async () => {
        const myTask = await Task.create({
            name: 'My In Progress Task',
            user_id: user.id,
            status: Task.STATUS.IN_PROGRESS,
        });
        const otherTask = await Task.create({
            name: 'Other In Progress Task',
            user_id: otherUser.id,
            status: Task.STATUS.IN_PROGRESS,
        });

        const res = await agent.get('/api/tasks/metrics');
        expect(res.status).toBe(200);

        const taskIds = res.body.tasks_in_progress.map((task) => task.id);
        expect(taskIds).toContain(myTask.id);
        expect(taskIds).not.toContain(otherTask.id);
    });

    it("GET /api/tasks/metrics should not suggest another user's projectless task", async () => {
        await Task.bulkCreate([
            {
                name: 'My Task 1',
                user_id: user.id,
                status: Task.STATUS.NOT_STARTED,
            },
            {
                name: 'My Task 2',
                user_id: user.id,
                status: Task.STATUS.NOT_STARTED,
            },
            {
                name: 'My Task 3',
                user_id: user.id,
                status: Task.STATUS.NOT_STARTED,
            },
        ]);
        const otherTask = await Task.create({
            name: 'Other Suggested Task',
            user_id: otherUser.id,
            status: Task.STATUS.NOT_STARTED,
        });

        const res = await agent.get('/api/tasks/metrics');
        expect(res.status).toBe(200);

        const suggestedTaskIds = res.body.suggested_tasks.map(
            (task) => task.id
        );
        expect(suggestedTaskIds).not.toContain(otherTask.id);
    });

    describe('can_edit display flag', () => {
        it("GET /api/task/:uid reports can_edit: true for the owner's own task", async () => {
            const myTask = await Task.create({
                name: 'My Task',
                user_id: user.id,
            });

            const res = await agent.get(`/api/task/${myTask.uid}`);
            expect(res.status).toBe(200);
            expect(res.body.can_edit).toBe(true);
        });

        it("GET /api/tasks reports can_edit: true for the owner's own task in the list", async () => {
            await Task.create({ name: 'My Task', user_id: user.id });

            const res = await agent.get('/api/tasks');
            expect(res.status).toBe(200);
            expect(res.body.tasks.length).toBeGreaterThan(0);
            res.body.tasks.forEach((task) => {
                expect(task.can_edit).toBe(true);
            });
        });

        it('GET /api/task/:uid reports can_edit: false for a ro-shared project task, and PATCH is still rejected with 403', async () => {
            const project = await Project.create({
                name: 'RO Shared Project',
                user_id: user.id,
            });
            await agent.post('/api/shares').send({
                resource_type: 'project',
                resource_uid: project.uid,
                target_user_email: otherUser.email,
                access_level: 'ro',
            });

            const otherAgent = request.agent(app);
            await otherAgent
                .post('/api/login')
                .send({ email: otherUser.email, password: 'password123' });
            await acceptAllInvitations(otherAgent);

            const sharedTask = await Task.create({
                name: 'Shared Task',
                user_id: user.id,
                project_id: project.id,
            });

            const getRes = await otherAgent.get(`/api/task/${sharedTask.uid}`);
            expect(getRes.status).toBe(200);
            expect(getRes.body.can_edit).toBe(false);

            const listRes = await otherAgent.get('/api/tasks');
            expect(listRes.status).toBe(200);
            const listedTask = listRes.body.tasks.find(
                (t) => t.uid === sharedTask.uid
            );
            expect(listedTask).toBeDefined();
            expect(listedTask.can_edit).toBe(false);

            // Enforcement is independent of the display flag: a ro user's
            // PATCH must still be rejected server-side.
            const patchRes = await otherAgent
                .patch(`/api/task/${sharedTask.uid}`)
                .send({ name: 'Attempted Edit' });
            expect(patchRes.status).toBe(403);
            expect(patchRes.body.error).toBe('Forbidden');
        });

        it('PATCH size on a ro-shared project task is rejected with 403 and the size is left unchanged', async () => {
            const project = await Project.create({
                name: 'RO Shared Project (size)',
                user_id: user.id,
            });
            await agent.post('/api/shares').send({
                resource_type: 'project',
                resource_uid: project.uid,
                target_user_email: otherUser.email,
                access_level: 'ro',
            });

            const otherAgent = request.agent(app);
            await otherAgent
                .post('/api/login')
                .send({ email: otherUser.email, password: 'password123' });
            await acceptAllInvitations(otherAgent);

            const sharedTask = await Task.create({
                name: 'Shared Sized Task',
                user_id: user.id,
                project_id: project.id,
                size: 'S',
            });

            const patchRes = await otherAgent
                .patch(`/api/task/${sharedTask.uid}`)
                .send({ size: 'XL' });
            expect(patchRes.status).toBe(403);

            const unchanged = await Task.findByPk(sharedTask.id);
            expect(unchanged.size).toBe('S');
        });

        it('serializeTask defaults can_edit to false (fail closed) when no access is resolved by the caller', async () => {
            const myTask = await Task.create({
                name: 'Unresolved Access Task',
                user_id: user.id,
            });

            // Neither canEdit nor canEditMap supplied: a caller that forgot
            // to resolve real access must never read as editable.
            const serialized = await serializeTask(myTask, 'UTC', {});
            expect(serialized.can_edit).toBe(false);

            // An explicit canEdit still wins over the default.
            const explicitTrue = await serializeTask(myTask, 'UTC', {
                canEdit: true,
            });
            expect(explicitTrue.can_edit).toBe(true);

            // A canEditMap without an entry for this task still falls back
            // to the fail-closed default, not an open one.
            const emptyMap = await serializeTask(myTask, 'UTC', {
                canEditMap: new Map(),
            });
            expect(emptyMap.can_edit).toBe(false);

            // A canEditMap with an entry for this task is honored.
            const populatedMap = await serializeTask(myTask, 'UTC', {
                canEditMap: new Map([[myTask.id, true]]),
            });
            expect(populatedMap.can_edit).toBe(true);
        });
    });

    describe('Subtask access via shared project (#1425)', () => {
        it('should let a project collaborator open a subtask created by another collaborator', async () => {
            const project = await Project.create({
                name: 'Shared Project',
                user_id: user.id,
            });
            await Permission.create({
                user_id: otherUser.id,
                resource_type: 'project',
                resource_uid: project.uid,
                access_level: 'rw',
                propagation: 'direct',
                granted_by_user_id: user.id,
            });

            const parentTask = await Task.create({
                name: 'Parent Task',
                user_id: user.id,
                project_id: project.id,
            });

            const createRes = await agent
                .patch(`/api/task/${parentTask.uid}`)
                .send({
                    subtasks: [
                        { name: 'Subtask', isNew: true, status: 'not_started' },
                    ],
                });
            expect(createRes.status).toBe(200);
            expect(createRes.body.subtasks).toHaveLength(1);
            const subtaskUid = createRes.body.subtasks[0].uid;

            const otherAgent = request.agent(app);
            await otherAgent
                .post('/api/login')
                .send({ email: otherUser.email, password: 'password123' });

            const getRes = await otherAgent.get(`/api/task/${subtaskUid}`);
            expect(getRes.status).toBe(200);
            expect(getRes.body.uid).toBe(subtaskUid);

            const deleteRes = await otherAgent.delete(
                `/api/task/${subtaskUid}`
            );
            expect(deleteRes.status).toBe(200);
        });
    });
});
