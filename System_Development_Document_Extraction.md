### Section 1: Implemented Features (For User Stories)

**User Authentication & Account Management**
- **Registration & Login**: Users can register via email verification code, login, logout, and manage forgotten passwords via email link.
- **Profile Update**: Users can update their username, password, email, and upload a profile portrait.
- **Account Deletion**: Users can delete their account permanently (requiring password verification).

**Contact (Friend) Management**
- **Friend Search & Discovery**: Users can search for other users by username.
- **Friend Requests**: Send, accept, or reject incoming friend requests. View pending friend requests.
- **Friend Deletion**: Remove a friend (optionally clear local history).
- **Friend Tags (Groups)**: Create, delete, and list custom tags to organize friends. Add or remove friends from specific tags.

**1-on-1 Chat**
- **Direct Messaging**: Users can send/receive real-time messages.
- **Conversation Management**: Direct conversations are synced. Users can mute notifications, pin the conversation, and mark messages as read.
- **Message Search & History**: Supports keyword and time-based message searching within a conversation. Pagination/scrolling through historical messages is supported.
- **Message Types & Features**: Text, image, interactive cards, and system notifications. Supports message quoting. Local deletion of specific messages from the user's inbox is also supported.

**Group Chat Management**
- **Group Creation**: Create a group with a custom name, avatar, and initial members.
- **Group Settings & Permissions**: Fetch detailed group info (member count, owner, top members). Owners can manage admin privileges, while owners/admins can post pinned group announcements.
- **Member Management**: Remove members, or members can voluntarily quit the group. Owners can disband the group.
- **Group Invites & Reviews**: Users can invite friends to groups. A review mechanism requires admins to approve/ignore pending group invites.

**Real-time Synchronization**
- **WebSocket Connection**: Real-time heartbeat keep-alive, message broadcasting, and event distribution. Unread message counts and sync updates are propagated instantly across clients.

---

### Section 2: Module Breakdown

**Frontend Module Breakdown**
- **Key Components**: React components responsible for the presentation layer (e.g., Chat Panels, Sidebars, Modals).
- **State Management**:
  - `UserContext`: Manages authentication state, user session token, and profile data fetching.
  - `ChatContext`: Integrates real-time WebSocket communication and local REST message histories, caching conversation lists and quoted messages.
  - `ContactContext`: Caches and refreshes friend lists, friend tags, and locally caches contact avatars via IndexedDB for performance.
- **API Service Layer**: Axios interceptor-based modules (`api/user.ts`, `api/chat.ts`, `api/friend.ts`, `api/group.ts`) abstracting HTTP REST endpoints into asynchronous typed functions.
- **Custom Hooks**: Hooks like `useWebSocket.ts` to manage the lifecycle of WebSocket connections (reconnection, ping-pong heartbeat) and `useChat.ts` to organize local messages by conversation ID.

**Backend Module Breakdown**
- **Key Routers (`api/routes`)**: Contains FastAPI APIRouter endpoints defining HTTP routes for `user`, `message`, `conversation`, `friend`, `group`, and `websocket`. These files map inputs (via Pydantic schemas) to specific Service functions, separating routing from core logic.
- **Services (`services/`)**: The business logic core. These functions take validated data from the routers and execute business rules (e.g., validating friend requests, broadcasting notifications, managing transaction scopes) before calling Repositories.
- **Repositories (`db/repositories/`)**: The exclusive data access layer. Uses `asyncpg` to execute raw, parameterized PostgreSQL queries (CRUD operations, complex joins for inbox/conversation mapping), completely decoupled from HTTP request handling.
- **Core / DB Management**: `db/database.py` manages the asyncpg connection pool lifecycle and handles initial system data setups. `core/ws_manager.py` acts as a singleton for WebSocket connection tracking, routing real-time payloads to connected clients.

---

### Section 3: Comprehensive API Specifications

**1. User API (`/api/user`)**
- **Send Register Email**
  - **Method & Route**: `POST /api/user/register/email`
  - **Request**: `{"email": "string"}`
  - **Response**: `{"code": 200, "msg": "string"}`
- **Register User**
  - **Method & Route**: `POST /api/user/register`
  - **Request**: `{"username": "string", "email": "string", "password": "string", "verification_code": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"user_id": 123}}`
- **Forget Password Send Email**
  - **Method & Route**: `POST /api/user/register/forgetpswdsend`
  - **Request**: `{"email": "string"}`
  - **Response**: `{"code": 200, "msg": "string"}`
- **Forget Password Set**
  - **Method & Route**: `POST /api/user/register/forgetpswdset`
  - **Request**: `{"email": "string", "password": "string", "verification_code": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Login**
  - **Method & Route**: `POST /api/user/login`
  - **Request**: `{"id": "string", "password": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"token": "string", "user": {"user_id": 1, "username": "string", "avatar_url": "string"}}}`
- **Logout**
  - **Method & Route**: `POST /api/user/logout`
  - **Request**: `{}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Delete Account**
  - **Method & Route**: `POST /api/user/delete`
  - **Request**: `{"password": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Edit Username**
  - **Method & Route**: `PUT /api/user/edit/username`
  - **Request**: `{"new_username": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Edit Password**
  - **Method & Route**: `PUT /api/user/edit/password`
  - **Request**: `{"old_password": "string", "new_password": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Edit Email**
  - **Method & Route**: `PUT /api/user/edit/email`
  - **Request**: `{"password": "string", "new-email": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Edit Portrait**
  - **Method & Route**: `PUT /api/user/edit/portrait`
  - **Request**: Multipart Form Data (`file`)
  - **Response**: `{"code": 200, "msg": "string", "data": {"avatar_url": "string"}}`
- **Get User Info**
  - **Method & Route**: `GET /api/user/info`
  - **Request**: None
  - **Response**: `{"code": 200, "id": 1, "username": "string", "avatar_url": "string", "email": "string"}`

**2. Message API (`/api/message`)**
- **Send Message**
  - **Method & Route**: `POST /api/message/send`
  - **Request**: `{"conversation_id": 1, "local_id": "string", "message_content": "string", "msg_type": "text|image|card|notify", "extra_data": {}, "quote_message_id": 0}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"msg_id": 1, "server_time": "datetime", "local_id": "string"}}`
- **Get Message History**
  - **Method & Route**: `POST /api/message/history`
  - **Request**: `{"conversation_id": 1, "start_msg_id": 0, "limit": 50}`
  - **Response**: `{"code": 200, "msg": "string", "data": [{"msg_id": 1, "msg_type": "string", "sender_id": 1, "msg_content": "string", "create_time": "datetime", "quote_msg_id": 0, "quote_num": 0}]}`
- **Search Messages**
  - **Method & Route**: `POST /api/message/search`
  - **Request**: `{"conversation_id": 1, "sender_id": 1, "start_time": "datetime", "end_time": "datetime", "keyword": "string", "limit": 20, "cursor_msg_id": 0}`
  - **Response**: `{"code": 200, "msg": "string", "data": [{"user_id": 1, "conversation_id": 1, "msg_id": 1, "msg": "string", "time": "datetime"}]}`
- **Delete Local Messages**
  - **Method & Route**: `DELETE /api/message`
  - **Request**: `{"conversation_id": 1, "message_id": 1}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`

**3. Conversation API (`/api/conversation`)**
- **Sync Conversations**
  - **Method & Route**: `GET /api/conversation/sync`
  - **Request**: None
  - **Response**: `{"conversations": [{"conversation_id": 1, "type": "private|group", "status": "normal|abnormal", "unread_count": 0, "last_ack_msg_id": 1, "last_msg_id": 1, "last_msg_type": "string", "last_msg_sender_id": 1, "last_msg_content": "string", "last_msg_send_time": "datetime", "is_pinned": false, "is_muted": false, "target_id": 1, "name": "string", "avatar_url": "string"}], "pending_friend_requests": 0, "pending_group_requests": 0}`
- **Read Acknowledgement**
  - **Method & Route**: `POST /api/conversation/read_ack`
  - **Request**: `{"conversation_id": 1, "msg_id": 1}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Mute Conversation**
  - **Method & Route**: `PUT /api/conversation/mute`
  - **Request**: `{"conversation_id": 1, "is_muted": true}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Pin Conversation**
  - **Method & Route**: `PUT /api/conversation/pin`
  - **Request**: `{"conversation_id": 1, "is_pinned": true}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Get Direct Conversation ID**
  - **Method & Route**: `GET /api/conversation/direct/{friend_user_id}`
  - **Request**: None
  - **Response**: `{"code": 200, "msg": "string", "data": {"conversation_id": 1}}`

**4. Group API (`/api/group`)**
- **Create Group**
  - **Method & Route**: `POST /api/group/create`
  - **Request**: `{"user_ids": [1, 2], "name": "string", "avatar": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"conversation_id": 1, "name": "string", "avatar": "string"}}`
- **Group Info**
  - **Method & Route**: `POST /api/group/info`
  - **Request**: `{"conversation_id": 1}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"conversation_id": 1, "conversation_name": "string", "conversation_avatar": "string", "member_count": 3, "owner_id": 1, "my_role": "string", "latest_announcement": null, "top_members": []}}`
- **Group Members**
  - **Method & Route**: `POST /api/group/members`
  - **Request**: `{"conversation_id": 1, "page": 1, "page_size": 20}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"total": 5, "page": 1, "page_size": 20, "list": []}}`
- **Manage Admin**
  - **Method & Route**: `PUT /api/group/admin`
  - **Request**: `{"conversation_id": 1, "user_id": 2, "role": "admin|member|owner"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Remove Member**
  - **Method & Route**: `DELETE /api/group/member`
  - **Request**: `{"conversation_id": 1, "user_id": 2}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Quit Group**
  - **Method & Route**: `POST /api/group/quit`
  - **Request**: `{"conversation_id": 1}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Disband (Bomb) Group**
  - **Method & Route**: `POST /api/group/bomb`
  - **Request**: `{"conversation_id": 1}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Post Announcement**
  - **Method & Route**: `POST /api/group/announcement`
  - **Request**: `{"conversation_id": 1, "msg": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"time": "string", "announcement_id": 1}}`
- **Invite Member**
  - **Method & Route**: `POST /api/group/invite`
  - **Request**: `{"conversation_id": 1, "user_id": 2}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"apply_id": 1}}`
- **Review Invite**
  - **Method & Route**: `POST /api/group/invite/review`
  - **Request**: `{"apply_id": 1, "status": "APPROVED|IGNORED"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Pending Invites**
  - **Method & Route**: `GET /api/group/invites/pending`
  - **Request**: None
  - **Response**: `{"code": 200, "data": [], "total": 0}`

**5. Friend API (`/api/friend`)**
- **Search Users**
  - **Method & Route**: `GET /api/friend/search`
  - **Request**: Query `?keyword=string&page=1&size=20`
  - **Response**: `{"code": 200, "msg": "string", "data": {"total": 1, "page": 1, "page_size": 20, "results": [{"user_id": 1, "username": "string", "avatar_url": "string"}]}}`
- **Apply Friend**
  - **Method & Route**: `POST /api/friend/apply`
  - **Request**: `{"target_user_id": 2, "message": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Handle Friend Request**
  - **Method & Route**: `POST /api/friend/handle`
  - **Request**: `{"request_id": 1, "action": "accepted|rejected"}`
  - **Response**: `{"code": 200, "msg": "string", "data": {"conversation_id": 1}}`
- **Remove Friend**
  - **Method & Route**: `POST /api/friend/remove`
  - **Request**: `{"friend_user_id": 2, "delete_history": false}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Get Friend List**
  - **Method & Route**: `GET /api/friend`
  - **Request**: None
  - **Response**: `{"code": 200, "msg": "string", "data": [{"user_id": 1, "username": "string", "avatar_url": "string", "status": "string", "be_friend_time": "datetime", "tags": []}]}`
- **Create Tag**
  - **Method & Route**: `POST /api/friend/tag/new`
  - **Request**: `{"tag_name": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Delete Tag**
  - **Method & Route**: `POST /api/friend/tag/delete`
  - **Request**: `{"tag_name": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Add Friends to Tag**
  - **Method & Route**: `POST /api/friend/tag/add`
  - **Request**: `{"tag_name": "string", "friend_ids": [1, 2]}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Query Friends by Tag**
  - **Method & Route**: `POST /api/friend/tag/query`
  - **Request**: `{"tag_name": "string"}`
  - **Response**: `{"code": 200, "msg": "string", "data": []}`
- **Remove Friend from Tag**
  - **Method & Route**: `POST /api/friend/tag/remove`
  - **Request**: `{"tag_name": "string", "friend_id": 2}`
  - **Response**: `{"code": 200, "msg": "string", "data": null}`
- **Get Other User Info**
  - **Method & Route**: `GET /api/friend/info/{target_user_id}`
  - **Request**: None
  - **Response**: `{"code": 200, "id": 2, "username": "string", "avatar_url": "string", "email": "string"}`
- **Get Friend Tag List**
  - **Method & Route**: `GET /api/friend/tag/list`
  - **Request**: None
  - **Response**: `{"code": 200, "msg": "string", "data": ["tag1"]}`
- **Pending Friend Requests**
  - **Method & Route**: `GET /api/friend/requests/pending`
  - **Request**: None
  - **Response**: `{"code": 200, "data": [], "total": 0}`

**6. WebSocket**
- **Endpoint**: `WS /websocket/ws?token=string`
  - Handles bidirectional JSON payloads for messaging, heartbeat, and real-time events.

---

### Section 4: Database Schema Design

- **`user_account`**
  - **Columns**: `user_id` (BIGSERIAL, PK), `username` (VARCHAR), `password` (VARCHAR), `email` (VARCHAR, UNIQUE), `avatar_url` (TEXT), `register_time` (TIMESTAMPTZ), `login_time` (TIMESTAMPTZ), `is_deleted` (BOOLEAN), `deleted_at` (TIMESTAMPTZ).

- **`friend_relationship`**
  - **Columns**: `user_id` (BIGINT, PK), `friend_user_id` (BIGINT, PK), `create_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `user_id` and `friend_user_id` both reference `user_account(user_id)`.

- **`friend_request`**
  - **Columns**: `request_id` (BIGSERIAL, PK), `sender_id` (BIGINT), `receiver_id` (BIGINT), `message` (TEXT), `status` (VARCHAR), `create_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `sender_id` and `receiver_id` reference `user_account(user_id)`.

- **`conversation`**
  - **Columns**: `conversation_id` (BIGSERIAL, PK), `type` (VARCHAR), `conversation_name` (VARCHAR), `avatar_url` (VARCHAR), `announcement` (TEXT), `create_time` (TIMESTAMPTZ), `last_msg_id` (BIGINT), `last_msg_time` (TIMESTAMPTZ), `is_disbanded` (BOOLEAN).

- **`conversation_member`**
  - **Columns**: `conversation_id` (BIGINT, PK), `member_user_id` (BIGINT, PK), `role` (VARCHAR), `is_muted` (BOOLEAN), `is_pinned` (BOOLEAN), `read_index` (BIGINT), `is_active` (BOOLEAN), `join_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `conversation_id` references `conversation(conversation_id)`. `member_user_id` references `user_account(user_id)`.

- **`message`**
  - **Columns**: `msg_id` (BIGSERIAL, PK), `msg_body` (JSONB), `quote_id` (BIGINT), `quote_count` (BIGINT).

- **`conversation_message`**
  - **Columns**: `conversation_id` (BIGINT, PK), `msg_id` (BIGINT, PK), `seq_id` (BIGINT, UNIQUE), `sender_id` (BIGINT), `create_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `conversation_id` references `conversation(conversation_id)`. `msg_id` references `message(msg_id)`. `sender_id` references `user_account(user_id)`.

- **`user_inbox`**
  - **Columns**: `user_id` (BIGINT, PK), `conversation_id` (BIGINT, PK), `msg_id` (BIGINT, PK), `is_read` (BOOLEAN), `create_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `user_id` references `user_account(user_id)`. `conversation_id` references `conversation(conversation_id)`. `msg_id` references `message(msg_id)`.

- **`user_friend_tag`**
  - **Columns**: `user_id` (BIGINT, PK), `tag_name` (VARCHAR, PK).
  - **Foreign Keys**: `user_id` references `user_account(user_id)`.

- **`friend_tag_mapping`**
  - **Columns**: `user_id` (BIGINT, PK), `friend_user_id` (BIGINT, PK), `tag_name` (VARCHAR, PK).
  - **Foreign Keys**: `(user_id, friend_user_id)` references `friend_relationship(user_id, friend_user_id)`. `(user_id, tag_name)` references `user_friend_tag(user_id, tag_name)`.

- **`group_announcement`**
  - **Columns**: `announcement_id` (BIGSERIAL, PK), `conversation_id` (BIGINT), `sender_id` (BIGINT), `content` (TEXT), `is_pinned` (BOOLEAN), `create_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `conversation_id` references `conversation(conversation_id)`. `sender_id` references `user_account(user_id)`.

- **`group_invite`**
  - **Columns**: `invite_id` (BIGSERIAL, PK), `conversation_id` (BIGINT), `inviter_id` (BIGINT), `invitee_id` (BIGINT), `status` (VARCHAR), `create_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `conversation_id` references `conversation(conversation_id)`. `inviter_id` and `invitee_id` reference `user_account(user_id)`.

- **`group_invite_admin_state`**
  - **Columns**: `invite_id` (BIGINT, PK), `admin_id` (BIGINT, PK), `state` (VARCHAR), `updated_time` (TIMESTAMPTZ).
  - **Foreign Keys**: `invite_id` references `group_invite(invite_id)`. `admin_id` references `user_account(user_id)`.
