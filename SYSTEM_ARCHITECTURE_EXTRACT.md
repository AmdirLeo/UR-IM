# System Architecture Extract - UR-IM

## Section 1: Implemented Features (For User Stories)

### 1. User Authentication & Profile Management
*   **Workflow:** Users can register an account, login via email/password, and retrieve forgotten passwords using an email verification code. Once logged in, users receive a JWT token used for all subsequent secure API calls. Users can also update their username, password, email, and upload/crop custom profile avatars. A feature exists to fully delete/logout an account.

### 2. Contact & Friend Management
*   **Workflow:** Users can globally search for other users by username. They can send friend requests which the recipient can either accept or reject. If accepted, a direct chat conversation is dynamically established, and WebSocket notifications are immediately dispatched to both parties to instantly update their friend lists and conversation views ("秒进聊天" feature). Users can group their friends using custom tags, and bi-directionally remove friends.

### 3. Messaging System (1-on-1 and Group Chat)
*   **Workflow:** Supports real-time text, image, card, and system notification message types over WebSockets. Users send messages via HTTP API or WS, and the backend routes them to recipients using WebSockets. Supports fetching historical messages via pagination/cursor and searching through message history by keyword, sender, or date. Messages can also be cited/quoted and deleted.

### 4. Group Chat & Member Management
*   **Workflow:** Users can create group chats, adding members either directly or via an invitation flow requiring admin approval. Group owners/admins can update group information, pin announcements, manage admin roles, and remove members. Members can independently set "Do Not Disturb" (mute) flags, pin the group to the top of their chat list, and voluntarily exit the group. The owner can completely disband the group.

### 5. Real-Time Event Push & WebSocket Connection Management
*   **Workflow:** An authenticated WebSocket connection manages real-time online status and message delivery. Connection managers handle "single-sign-on" by kicking out users if they log in from another device. It includes automatic heartbeat tracking and timeout management to cleanly disconnect idle/zombie connections.

---

## Section 2: Module Breakdown

### Frontend Modules
*   **Key Components:**
    *   **Auth (`Auth.tsx`):** Handles user registration, login, and password recovery.
    *   **Main Layout (`MainLayout.tsx`, `Sidebar.tsx`, `ChatList.tsx`, `ChatPanel.tsx`):** Coordinates the primary chat view, conversation switching, and message rendering.
    *   **Contact Management (`ContactList.tsx`, `ContactDetail.tsx`, `AddFriendModal.tsx`, `FriendRequestsModal.tsx`):** Manages rendering friends, handling friend requests, and viewing detailed profiles.
    *   **Group Management (`CreateGroupModal.tsx`, `GroupInfoPanel.tsx`, `GroupAnnouncementsListModal.tsx`):** UI for group creation, displaying group meta-information, and managing members/announcements.
*   **State Management (React Context):**
    *   **`UserContext`:** Manages global authenticated user details, login state, and JWT storage.
    *   **`ChatContext`:** Manages active chat sessions, current selected conversation, and real-time message arrays.
    *   **`ContactContext`:** Manages the state of the friend list, friend requests, and group list.
*   **API Service Layer (`src/api/`):**
    *   **`api.ts`:** Global Axios instance intercepting requests to inject JWT tokens and handling 401 unauthenticated errors.
    *   **`friend.ts`, `user.ts`, `chat.ts`, `group.ts`:** Module-specific abstractions translating frontend intent into correct backend REST endpoint calls.

### Backend Modules
*   **Key Routers (`api/routes/`):**
    *   **`user.py`:** Endpoints for user lifecycle (register, login, edit profile).
    *   **`friend.py`:** Endpoints for searching, adding, tagging, and removing friends.
    *   **`conversation.py`:** Endpoints managing the meta-state of chats (read acknowledgments, mute, pin).
    *   **`message.py`:** Endpoints for sending, history fetching, and searching chat messages.
    *   **`group.py`:** Endpoints for complex group interactions (create, invite, admin management, announcements).
    *   **`websocket.py`:** Upgrades HTTP connections to WebSockets, handles payload routing, and WebSocket authentication.
*   **Services Layer (`services/`):**
    *   Contains the core business logic (e.g., `user_service.py`, `friend_service.py`). Decouples HTTP request parsing from actual application logic. It enforces business rules (like checking if a user is an admin before allowing member removal).
*   **Repositories Layer (`db/repositories/`):**
    *   The exclusive layer for direct SQL execution against PostgreSQL (e.g., `user_repo.py`, `message_repo.py`). Ensures that the Service layer remains agnostic of the underlying SQL dialect and schema structure.

---

## Section 3: Comprehensive API Specifications

### 1. User Management (`/api/user`)
*   **User Register**
    *   **Method & Endpoint:** `POST /api/user/register`
    *   **Request:** `{"username": "str", "password": "str", "email": "str", "verification_code": "str"}`
    *   **Response:** `{"code": 200, "id": int}`
    *   **Error Responses:** 422 Validation Error.
*   **User Login**
    *   **Method & Endpoint:** `POST /api/user/login`
    *   **Request:** `{"id": "str", "password": "str"}`
    *   **Response:** `{"code": 200, "token": "str"}`
    *   **Error Responses:** 422 Validation Error, 401 Unauthorized.
*   **User Logout**
    *   **Method & Endpoint:** `POST /api/user/logout`
    *   **Request:** `{}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **User Delete**
    *   **Method & Endpoint:** `POST /api/user/delete`
    *   **Request:** `{}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **User Edit Profile (Various)**
    *   **Method & Endpoint:** `PUT /api/user/edit/username`, `PUT /api/user/edit/password`, `PUT /api/user/edit/email`, `PUT /api/user/edit/portrait`
    *   **Request:** Varies by field (e.g., `{"user_name": "str", "old_password": "str", "new_password": "str", "email": "str"}`)
    *   **Response:** `{"code": 200, "msg": "str"}` (Portrait edit returns `{"code": 200, "avatar_url": "str"}`)
*   **Get User Info**
    *   **Method & Endpoint:** `GET /api/user/info`
    *   **Response:** `{...UserInfoResponse Schema...}`

### 2. Friend Management (`/api/friend`)
*   **Search User**
    *   **Method & Endpoint:** `GET /api/friend/search`
    *   **Response:** `{"code": 200, "msg": "str", "data": [{"user_id": int, "username": "str", "avatar_url": "str"}]}`
*   **Apply Friend**
    *   **Method & Endpoint:** `POST /api/friend/apply`
    *   **Request:** `{"target_user_id": int, "message": "str"}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **Handle Friend Request**
    *   **Method & Endpoint:** `POST /api/friend/handle`
    *   **Request:** `{"request_id": int, "action": "accepted|rejected"}`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"conversation_id": int}}`
*   **Remove Friend**
    *   **Method & Endpoint:** `POST /api/friend/remove`
    *   **Request:** `{"friend_id": int}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **Get Friend List**
    *   **Method & Endpoint:** `GET /api/friend`
    *   **Response:** `{"code": 200, "msg": "str", "data": [{"user_id": int, "username": "str", "avatar_url": "str", "tag": "str", "be_friend_time": "datetime"}]}`
*   **Friend Tags (Create, Add, Remove, List)**
    *   **Create Tag:** `POST /api/friend/tag/new` | Req: `{"tag_name": "str"}` | Res: `{"code": 200, "msg": "str"}`
    *   **Add Friends to Tag:** `POST /api/friend/tag/add` | Req: `{"tag_name": "str", "friend_ids": [int]}` | Res: `{"code": 200, "msg": "str"}`
    *   **Remove Friend from Tag:** `POST /api/friend/tag/remove` | Req: `{"tag_name": "str", "friend_id": int}` | Res: `{"code": 200, "msg": "str"}`
    *   **Delete Tag:** `POST /api/friend/tag/delete` | Req: `{"tag_name": "str"}` | Res: `{"code": 200, "msg": "str"}`
    *   **Query Tag:** `POST /api/friend/tag/query` | Req: `{"tag_name": "str"}` | Res: `{"code": 200, "msg": "str", "data": [...]}`
    *   **List Tags:** `GET /api/friend/tag/list` | Res: `{"code": 200, "msg": "str", "data": ["str"]}`

### 3. Conversation Management (`/api/conversation`)
*   **Get Direct Conversation ID**
    *   **Method & Endpoint:** `GET /api/conversation/direct/{friend_user_id}`
    *   **Response:** `{"code": 200, "data": {"conversation_id": int}}`
*   **Read Acknowledgment**
    *   **Method & Endpoint:** `POST /api/conversation/read_ack`
    *   **Request:** `{"conversation_id": int, "msg_id": int}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **Mute Conversation**
    *   **Method & Endpoint:** `PUT /api/conversation/mute`
    *   **Request:** `{"conversation_id": int, "is_muted": bool}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **Pin Conversation**
    *   **Method & Endpoint:** `PUT /api/conversation/pin`
    *   **Request:** `{"conversation_id": int, "is_pinned": bool}`
    *   **Response:** `{"code": 200, "msg": "str"}`
*   **Get Conversations List**
    *   **Method & Endpoint:** `GET /api/conversation`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"conversations": [{"conversation_id": int, "type": "str", "status": "str", "unread_count": int, "last_ack_msg_id": int, "last_msg_id": int, "last_msg_type": "str", "last_msg_sender_id": int, "last_msg_content": "str", "last_msg_send_time": "datetime", "is_pinned": bool, "is_muted": bool, "target_id": int, "name": "str", "avatar_url": "str"}], "pending_friend_requests": int, "pending_group_requests": int}}`

### 4. Message Management (`/api/message`)
*   **Send Message**
    *   **Method & Endpoint:** `POST /api/message/send`
    *   **Request:** `{"conversation_id": int, "local_id": "str", "message_content": "str", "msg_type": "text|image|card|notify", "extra_data": {}, "quote_message_id": int}`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"msg_id": int, "server_time": "datetime", "local_id": "str", "sender_name": "str", "quote_sender_name": "str"}}`
*   **Get Message History**
    *   **Method & Endpoint:** `POST /api/message/history`
    *   **Request:** `{"conversation_id": int, "start_msg_id": int, "limit": int}`
    *   **Response:** `{"code": 200, "data": [{"msg_id": int, "msg_type": "str", "sender_id": int, "msg_content": "str", "create_time": "datetime", "quote_msg_id": int, "quote_num": int, "sender_name": "str", "quote_sender_name": "str"}]}`
*   **Search Message**
    *   **Method & Endpoint:** `POST /api/message/search`
    *   **Request:** `{"conversation_id": int, "keyword": "str", "limit": int, "cursor_msg_id": int, ...}`
    *   **Response:** `{"code": 200, "data": [{"user_id": int, "conversation_id": int, "msg_id": int, "msg": "str", "time": "datetime", "sender_name": "str", "quote_sender_name": "str"}]}`
*   **Delete Message**
    *   **Method & Endpoint:** `DELETE /api/message`
    *   **Request:** `{"conversation_id": int, "message_id": int}`
    *   **Response:** `{"code": 200, "data": null}`

### 5. Group Management (`/api/group`)
*   **Create Group**
    *   **Method & Endpoint:** `POST /api/group/create`
    *   **Request:** `{"user_ids": [int], "name": "str", "avatar": "str"}`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"conversation_id": int, "name": "str", "avatar": "str"}}`
*   **Get Group Info**
    *   **Method & Endpoint:** `POST /api/group/info`
    *   **Request:** `{"conversation_id": int}`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"conversation_id": int, "conversation_name": "str", "conversation_avatar": "str", "member_count": int, "owner_id": int, "my_role": "str", "latest_announcement": {...}, "top_members": [...]}}`
*   **Manage Admin Role**
    *   **Method & Endpoint:** `PUT /api/group/admin`
    *   **Request:** `{"conversation_id": int, "user_id": int, "role": "admin|member|owner"}`
    *   **Response:** `{"code": 200, "msg": "str", "data": null}`
*   **Remove Member**
    *   **Method & Endpoint:** `DELETE /api/group/member`
    *   **Request:** `{"conversation_id": int, "user_id": int}`
    *   **Response:** `{"code": 200, "msg": "str", "data": null}`
*   **Quit Group**
    *   **Method & Endpoint:** `POST /api/group/quit`
    *   **Request:** `{"conversation_id": int}`
    *   **Response:** `{"code": 200, "msg": "str", "data": null}`
*   **Disband/Bomb Group**
    *   **Method & Endpoint:** `POST /api/group/bomb`
    *   **Request:** `{"conversation_id": int}`
    *   **Response:** `{"code": 200, "msg": "str", "data": null}`
*   **Invite Member**
    *   **Method & Endpoint:** `POST /api/group/invite`
    *   **Request:** `{"conversation_id": int, "user_id": int}`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"apply_id": int}}`
*   **Batch Invite Members**
    *   **Method & Endpoint:** `POST /api/group/invite/batch`
    *   **Request:** `{"conversation_id": int, "user_ids": [int]}`
    *   **Response:** `{"code": 200, "msg": "str", "data": {"applies": [{"user_id": int, "apply_id": int}]}}`
*   **Get Group List**
    *   **Method & Endpoint:** `GET /api/group`
    *   **Response:** `{"code": 200, "msg": "str", "data": [{"conversation_id": int, "conversation_name": "str", "avatar_url": "str", "role": "str", "join_time": "datetime"}]}`
*   **Update Group Name**
    *   **Method & Endpoint:** `PUT /api/group/name`
    *   **Request:** `{"conversation_id": int, "new_name": "str"}`
    *   **Response:** `{"code": 200, "msg": "str", "data": null}`

### 6. WebSocket Events
*   **Endpoint:** `ws://<host>/ws?token=<JWT>`
*   **Client to Server Payloads:**
    *   Ping: `{"type": "ping"}`
    *   Send Message (Legacy/Alternate): `{"target_id": int|null, "content": "str"}`
*   **Server to Client Payloads:**
    *   System Events: `{"type": "system", "message": "str", "msg_type": "kicked_out" (optional)}`
    *   Private Message Dispatch: `{"type": "private", "from": int, "content": "str"}`
    *   Broadcast Dispatch: `{"type": "broadcast", "from": int, "content": "str"}`
    *   Error Dispatch: `{"type": "error", "message": "str"}`

---

## Section 4: Database Schema Design

### 1. `user_account`
*   **Columns:** `user_id` (BIGSERIAL, **PK**), `username` (VARCHAR(255)), `password` (VARCHAR(255)), `email` (VARCHAR(255), UNIQUE), `avatar_url` (TEXT), `register_time` (TIMESTAMPTZ), `login_time` (TIMESTAMPTZ), `is_deleted` (BOOLEAN), `deleted_at` (TIMESTAMPTZ).
*   **Relationships:** Core entity referenced heavily by almost all other tables.

### 2. `friend_relationship`
*   **Columns:** `user_id` (BIGINT, **PK**, FK to `user_account.user_id`), `friend_user_id` (BIGINT, **PK**, FK to `user_account.user_id`), `create_time` (TIMESTAMPTZ).

### 3. `friend_request`
*   **Columns:** `request_id` (BIGSERIAL, **PK**), `sender_id` (BIGINT, FK to `user_account`), `receiver_id` (BIGINT, FK to `user_account`), `message` (TEXT), `status` (VARCHAR(20)), `create_time` (TIMESTAMPTZ).

### 4. `conversation`
*   **Columns:** `conversation_id` (BIGSERIAL, **PK**), `type` (VARCHAR(20)), `conversation_name` (VARCHAR(255)), `avatar_url` (VARCHAR(1024)), `announcement` (TEXT), `create_time` (TIMESTAMPTZ), `last_msg_id` (BIGINT), `last_msg_time` (TIMESTAMPTZ), `is_disbanded` (BOOLEAN).

### 5. `conversation_member`
*   **Columns:** `conversation_id` (BIGINT, **PK**, FK to `conversation`), `member_user_id` (BIGINT, **PK**, FK to `user_account`), `role` (VARCHAR(20)), `is_muted` (BOOLEAN), `is_pinned` (BOOLEAN), `read_index` (BIGINT), `is_active` (BOOLEAN), `join_time` (TIMESTAMPTZ).

### 6. `message`
*   **Columns:** `msg_id` (BIGSERIAL, **PK**), `msg_body` (JSONB), `quote_id` (BIGINT), `quote_count` (BIGINT).

### 7. `conversation_message`
*   **Columns:** `conversation_id` (BIGINT, **PK**, FK to `conversation`), `msg_id` (BIGINT, **PK**, FK to `message`), `seq_id` (BIGINT), `sender_id` (BIGINT, FK to `user_account`), `create_time` (TIMESTAMPTZ).

### 8. `user_inbox`
*   **Columns:** `user_id` (BIGINT, **PK**, FK to `user_account`), `conversation_id` (BIGINT, **PK**, FK to `conversation`), `msg_id` (BIGINT, **PK**, FK to `message`), `is_read` (BOOLEAN), `create_time` (TIMESTAMPTZ).

### 9. `user_friend_tag` & `friend_tag_mapping`
*   `user_friend_tag` **Columns:** `user_id` (BIGINT, **PK**, FK to `user_account`), `tag_name` (VARCHAR(50), **PK**).
*   `friend_tag_mapping` **Columns:** `user_id` (BIGINT, **PK**, FK to `friend_relationship`), `friend_user_id` (BIGINT, **PK**, FK to `friend_relationship`), `tag_name` (VARCHAR(50), **PK**, FK to `user_friend_tag`).

### 10. `group_announcement`
*   **Columns:** `announcement_id` (BIGSERIAL, **PK**), `conversation_id` (BIGINT, FK to `conversation`), `sender_id` (BIGINT, FK to `user_account`), `content` (TEXT), `is_pinned` (BOOLEAN), `create_time` (TIMESTAMPTZ).

### 11. `group_invite`
*   **Columns:** `invite_id` (BIGSERIAL, **PK**), `conversation_id` (BIGINT, FK to `conversation`), `inviter_id` (BIGINT, FK to `user_account`), `invitee_id` (BIGINT, FK to `user_account`), `status` (VARCHAR(20)), `create_time` (TIMESTAMPTZ).

### 12. `group_invite_admin_state`
*   **Columns:** `invite_id` (BIGINT, **PK**, FK to `group_invite`), `admin_id` (BIGINT, **PK**, FK to `user_account`), `state` (VARCHAR(20)), `updated_time` (TIMESTAMPTZ).
