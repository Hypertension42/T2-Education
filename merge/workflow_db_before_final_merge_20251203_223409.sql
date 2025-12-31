--
-- PostgreSQL database dump
--

\restrict BbLuUT4SxGuqj34wC8xVKlCTenv8I0lxWkQwDYJJddGPaZi5CPNLPrHfvdvOOgJ

-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agreements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.agreements (
    id uuid NOT NULL,
    code character varying(50) NOT NULL,
    title character varying(200) NOT NULL,
    content text NOT NULL,
    version character varying(20) NOT NULL,
    is_required boolean DEFAULT true NOT NULL,
    is_active boolean DEFAULT false NOT NULL,
    published_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.agreements OWNER TO postgres;

--
-- Name: ai_evaluations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_evaluations (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    weak_points jsonb,
    suggestions text,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    points_cost integer DEFAULT 10 NOT NULL,
    completed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.ai_evaluations OWNER TO postgres;

--
-- Name: answers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.answers (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    question_id uuid NOT NULL,
    user_answer jsonb NOT NULL,
    is_correct boolean NOT NULL,
    time_spent integer,
    points_cost integer DEFAULT 1 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.answers OWNER TO postgres;

--
-- Name: migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.migrations (
    id integer NOT NULL,
    "timestamp" bigint NOT NULL,
    name character varying NOT NULL
);


ALTER TABLE public.migrations OWNER TO postgres;

--
-- Name: migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.migrations_id_seq OWNER TO postgres;

--
-- Name: migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.migrations_id_seq OWNED BY public.migrations.id;


--
-- Name: orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.orders (
    id uuid NOT NULL,
    order_no character varying(32) NOT NULL,
    user_id uuid NOT NULL,
    type character varying NOT NULL,
    amount numeric(10,2) NOT NULL,
    points integer NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    payment_method character varying,
    transaction_no character varying(64),
    paid_at timestamp without time zone,
    cancelled_at timestamp without time zone,
    refunded_at timestamp without time zone,
    remark text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.orders OWNER TO postgres;

--
-- Name: payment_notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment_notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    notification_type character varying(20) NOT NULL,
    raw_data jsonb NOT NULL,
    signature character varying(512),
    is_verified boolean DEFAULT false NOT NULL,
    is_processed boolean DEFAULT false NOT NULL,
    processed_at timestamp without time zone,
    error_message text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.payment_notifications OWNER TO postgres;

--
-- Name: COLUMN payment_notifications.id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.id IS '主键ID';


--
-- Name: COLUMN payment_notifications.order_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.order_id IS '关联的订单ID';


--
-- Name: COLUMN payment_notifications.notification_type; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.notification_type IS '通知类型：payment（支付）/refund（退款）';


--
-- Name: COLUMN payment_notifications.raw_data; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.raw_data IS '微信回调的原始数据（完整保存）';


--
-- Name: COLUMN payment_notifications.signature; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.signature IS '签名信息';


--
-- Name: COLUMN payment_notifications.is_verified; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.is_verified IS '签名是否验证通过';


--
-- Name: COLUMN payment_notifications.is_processed; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.is_processed IS '是否已处理（幂等性控制）';


--
-- Name: COLUMN payment_notifications.processed_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.processed_at IS '处理时间';


--
-- Name: COLUMN payment_notifications.error_message; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.error_message IS '处理失败的错误信息';


--
-- Name: COLUMN payment_notifications.created_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_notifications.created_at IS '创建时间（回调接收时间）';


--
-- Name: payment_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_no character varying(64) NOT NULL,
    user_id uuid NOT NULL,
    package_id uuid NOT NULL,
    package_snapshot jsonb NOT NULL,
    amount numeric(10,2) NOT NULL,
    points integer NOT NULL,
    is_first_charge boolean DEFAULT false NOT NULL,
    payment_method character varying(20) NOT NULL,
    status character varying(20) NOT NULL,
    paid_at timestamp without time zone,
    expired_at timestamp without time zone NOT NULL,
    cancelled_at timestamp without time zone,
    refunded_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    third_party_order_no character varying(64),
    payment_url text,
    qrcode_url text,
    deleted_at timestamp without time zone
);


ALTER TABLE public.payment_orders OWNER TO postgres;

--
-- Name: COLUMN payment_orders.id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.id IS '主键ID';


--
-- Name: COLUMN payment_orders.order_no; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.order_no IS '订单号（唯一）';


--
-- Name: COLUMN payment_orders.user_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.user_id IS '用户ID';


--
-- Name: COLUMN payment_orders.package_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.package_id IS '套餐ID';


--
-- Name: COLUMN payment_orders.package_snapshot; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.package_snapshot IS '套餐快照（防止套餐修改影响历史订单）';


--
-- Name: COLUMN payment_orders.amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.amount IS '应付金额（元）';


--
-- Name: COLUMN payment_orders.points; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.points IS '积分数量';


--
-- Name: COLUMN payment_orders.is_first_charge; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.is_first_charge IS '是否首充订单';


--
-- Name: COLUMN payment_orders.payment_method; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.payment_method IS '支付方式：wechat/alipay';


--
-- Name: COLUMN payment_orders.status; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.status IS '订单状态：pending/paid/cancelled/expired/refunded';


--
-- Name: COLUMN payment_orders.paid_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.paid_at IS '支付完成时间';


--
-- Name: COLUMN payment_orders.expired_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.expired_at IS '订单过期时间（创建后15分钟）';


--
-- Name: COLUMN payment_orders.cancelled_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.cancelled_at IS '取消时间';


--
-- Name: COLUMN payment_orders.refunded_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.refunded_at IS '退款时间';


--
-- Name: COLUMN payment_orders.created_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.created_at IS '创建时间';


--
-- Name: COLUMN payment_orders.updated_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.updated_at IS '更新时间';


--
-- Name: COLUMN payment_orders.third_party_order_no; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.third_party_order_no IS '第三方支付平台订单号';


--
-- Name: COLUMN payment_orders.payment_url; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.payment_url IS '支付跳转URL';


--
-- Name: COLUMN payment_orders.qrcode_url; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.qrcode_url IS '支付二维码URL';


--
-- Name: COLUMN payment_orders.deleted_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_orders.deleted_at IS '软删除时间';


--
-- Name: payment_refunds; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment_refunds (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    refund_no character varying(64) NOT NULL,
    refund_amount numeric(10,2) NOT NULL,
    refund_points integer NOT NULL,
    reason text,
    status character varying(20) NOT NULL,
    wechat_refund_id character varying(64),
    operator_id uuid,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.payment_refunds OWNER TO postgres;

--
-- Name: COLUMN payment_refunds.id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.id IS '主键ID';


--
-- Name: COLUMN payment_refunds.order_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.order_id IS '关联的订单ID';


--
-- Name: COLUMN payment_refunds.refund_no; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.refund_no IS '退款单号（唯一）';


--
-- Name: COLUMN payment_refunds.refund_amount; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.refund_amount IS '退款金额（元）';


--
-- Name: COLUMN payment_refunds.refund_points; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.refund_points IS '退回的积分数量';


--
-- Name: COLUMN payment_refunds.reason; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.reason IS '退款原因';


--
-- Name: COLUMN payment_refunds.status; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.status IS '退款状态：pending（处理中）/success（成功）/failed（失败）';


--
-- Name: COLUMN payment_refunds.wechat_refund_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.wechat_refund_id IS '微信退款单号';


--
-- Name: COLUMN payment_refunds.operator_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.operator_id IS '操作员ID（管理员）';


--
-- Name: COLUMN payment_refunds.created_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.created_at IS '创建时间';


--
-- Name: COLUMN payment_refunds.updated_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.payment_refunds.updated_at IS '更新时间';


--
-- Name: points_accounts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.points_accounts (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    balance integer DEFAULT 0 NOT NULL,
    total_earned integer DEFAULT 0 NOT NULL,
    total_spent integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.points_accounts OWNER TO postgres;

--
-- Name: points_packages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.points_packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(50) NOT NULL,
    price numeric(10,2) NOT NULL,
    base_points integer NOT NULL,
    bonus_points integer DEFAULT 0 NOT NULL,
    total_points integer NOT NULL,
    first_charge_double boolean DEFAULT false NOT NULL,
    is_recommended boolean DEFAULT false NOT NULL,
    is_hot boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.points_packages OWNER TO postgres;

--
-- Name: COLUMN points_packages.id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.id IS '主键ID';


--
-- Name: COLUMN points_packages.name; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.name IS '套餐名称（如：体验包、月卡套餐、至尊包）';


--
-- Name: COLUMN points_packages.price; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.price IS '价格（元）';


--
-- Name: COLUMN points_packages.base_points; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.base_points IS '基础积分';


--
-- Name: COLUMN points_packages.bonus_points; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.bonus_points IS '赠送积分';


--
-- Name: COLUMN points_packages.total_points; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.total_points IS '总积分（基础+赠送）';


--
-- Name: COLUMN points_packages.first_charge_double; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.first_charge_double IS '是否支持首充双倍';


--
-- Name: COLUMN points_packages.is_recommended; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.is_recommended IS '是否推荐套餐';


--
-- Name: COLUMN points_packages.is_hot; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.is_hot IS '是否热门套餐';


--
-- Name: COLUMN points_packages.sort_order; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.sort_order IS '排序（数字越大越靠前）';


--
-- Name: COLUMN points_packages.is_active; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.is_active IS '是否启用';


--
-- Name: COLUMN points_packages.created_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.created_at IS '创建时间';


--
-- Name: COLUMN points_packages.updated_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.updated_at IS '更新时间';


--
-- Name: COLUMN points_packages.deleted_at; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.points_packages.deleted_at IS '软删除时间';


--
-- Name: points_transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.points_transactions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    type character varying NOT NULL,
    amount integer NOT NULL,
    balance integer NOT NULL,
    status character varying DEFAULT 'success'::character varying NOT NULL,
    description text,
    related_id uuid,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.points_transactions OWNER TO postgres;

--
-- Name: questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.questions (
    id uuid NOT NULL,
    subject_id uuid NOT NULL,
    type character varying NOT NULL,
    content text NOT NULL,
    options jsonb NOT NULL,
    answer jsonb NOT NULL,
    explanation text,
    difficulty character varying DEFAULT 'medium'::character varying NOT NULL,
    answer_count integer DEFAULT 0 NOT NULL,
    correct_count integer DEFAULT 0 NOT NULL,
    source_file character varying(500),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.questions OWNER TO postgres;

--
-- Name: subjects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subjects (
    id uuid NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    question_count integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.subjects OWNER TO postgres;

--
-- Name: user_agreement_signatures; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_agreement_signatures (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    agreement_id uuid NOT NULL,
    signature_type character varying(20) NOT NULL,
    related_order_id uuid,
    ip_address character varying(45),
    user_agent character varying(500),
    signed_at timestamp without time zone DEFAULT now() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.user_agreement_signatures OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid NOT NULL,
    username character varying(50) NOT NULL,
    email character varying(100) NOT NULL,
    password character varying NOT NULL,
    role character varying DEFAULT 'student'::character varying NOT NULL,
    status character varying DEFAULT 'active'::character varying NOT NULL,
    full_name character varying(100),
    avatar character varying(500),
    last_login_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: wrong_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.wrong_questions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    question_id uuid NOT NULL,
    wrong_count integer DEFAULT 1 NOT NULL,
    last_wrong_at timestamp without time zone DEFAULT now() NOT NULL,
    is_mastered boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone
);


ALTER TABLE public.wrong_questions OWNER TO postgres;

--
-- Name: migrations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.migrations ALTER COLUMN id SET DEFAULT nextval('public.migrations_id_seq'::regclass);


--
-- Data for Name: agreements; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.agreements (id, code, title, content, version, is_required, is_active, published_at, created_at, updated_at, deleted_at) FROM stdin;
0ccbc3ac-454c-4821-bdbe-b3d673291468	user_service	T2 Education 用户服务协议	<h2>T2 Education 用户服务协议</h2>\n<p><strong>版本号：</strong>1.0.0</p>\n<p><strong>生效日期：</strong>2024年1月1日</p>\n<p><strong>更新日期：</strong>2024年1月1日</p>\n\n<hr/>\n\n<h3>导言</h3>\n<p>欢迎您使用 T2 Education 医学在职考研在线学习平台（以下简称"本平台"或"我们"）。在您注册成为本平台用户之前，请您仔细阅读本《用户服务协议》（以下简称"本协议"）的全部内容。<strong>如果您不同意本协议的任何条款，请您立即停止注册及使用本平台服务。</strong></p>\n<p>本协议是您与 T2 Education 之间关于使用本平台各项服务的法律协议。点击"同意"或以其他方式确认接受本协议，即表示您已充分阅读、理解并同意接受本协议的全部内容。</p>\n\n<h3>第一条 定义与解释</h3>\n<p><strong>1.1 "本平台"</strong>指 T2 Education 医学在职考研在线学习平台，包括但不限于网站（域名为 t2education.com）及相关移动应用程序。</p>\n<p><strong>1.2 "用户"</strong>指注册、登录、使用本平台服务的个人，包括学员用户和访客用户。</p>\n<p><strong>1.3 "服务"</strong>指本平台向用户提供的各项在线教育服务，包括但不限于题库练习、错题管理、AI智能评估、学习数据分析等功能。</p>\n<p><strong>1.4 "积分"</strong>指用户在本平台购买的虚拟权益凭证，用于解锁和使用平台付费功能。</p>\n<p><strong>1.5 "内容"</strong>指本平台提供的所有题目、解析、学习资料、视频、音频、图片、文字等信息。</p>\n\n<h3>第二条 服务内容</h3>\n<p><strong>2.1 核心服务</strong></p>\n<ul>\n  <li><strong>题库答题：</strong>提供医学各科目（内科学、外科学、妇产科学、儿科学等）的在线练习题库，支持随机抽题、按科目练习等模式。</li>\n  <li><strong>错题管理：</strong>自动收集用户答错的题目，形成个人错题集，支持错题回顾和针对性练习。</li>\n  <li><strong>AI智能评估：</strong>基于用户答题数据，通过人工智能技术分析用户薄弱知识点，提供个性化学习建议。</li>\n  <li><strong>学习统计：</strong>记录用户学习轨迹，提供答题正确率、学习时长、进步曲线等数据统计。</li>\n</ul>\n<p><strong>2.2 服务调整</strong></p>\n<p>本平台有权根据业务发展需要，随时调整、增加或减少服务内容，并通过平台公告、站内消息等方式提前通知用户。因服务调整给用户造成的影响，本平台将按照合理方式予以处理。</p>\n\n<h3>第三条 账户注册与管理</h3>\n<p><strong>3.1 注册条件</strong></p>\n<ul>\n  <li>您必须是具有完全民事行为能力的自然人。若您是未满18周岁的未成年人，请在监护人的指导和同意下完成注册。</li>\n  <li>您应当使用真实、准确、合法的信息进行注册，不得冒用他人信息或使用虚假信息。</li>\n</ul>\n<p><strong>3.2 账户安全</strong></p>\n<ul>\n  <li>您应妥善保管账户信息和密码，不得将账户转让、出租、借用给他人使用。</li>\n  <li>因您个人原因导致账户被盗用、密码泄露等造成的损失，由您自行承担。</li>\n  <li>如发现账户被盗用或存在其他安全问题，请立即通知本平台，我们将协助您采取必要措施。</li>\n</ul>\n<p><strong>3.3 账户注销</strong></p>\n<p>您有权申请注销账户。账户注销后，您的学习记录、积分余额等数据将被清除且无法恢复，请谨慎操作。</p>\n\n<h3>第四条 用户行为规范</h3>\n<p><strong>4.1 合法使用</strong></p>\n<p>您在使用本平台服务时，应遵守中华人民共和国相关法律法规，不得利用本平台从事任何违法违规活动。</p>\n<p><strong>4.2 禁止行为</strong></p>\n<p>您不得实施以下行为：</p>\n<ul>\n  <li>发布、传播违法、违规、淫秽、暴力、恐怖、欺诈等不良信息；</li>\n  <li>侵犯他人知识产权、隐私权、肖像权等合法权益；</li>\n  <li>以任何方式复制、下载、传播、销售本平台的题目、解析等教学内容；</li>\n  <li>使用任何自动化程序、脚本、爬虫等方式获取本平台数据或干扰本平台正常运行；</li>\n  <li>利用技术手段绕过本平台的访问控制、安全机制或付费限制；</li>\n  <li>对本平台进行反向工程、反编译、反汇编等操作；</li>\n  <li>冒充本平台工作人员或其他用户；</li>\n  <li>其他违反法律法规或本协议规定的行为。</li>\n</ul>\n<p><strong>4.3 违规处理</strong></p>\n<p>如您违反上述规定，本平台有权采取警告、限制功能、暂停服务、封禁账户等措施，并保留追究法律责任的权利。</p>\n\n<h3>第五条 知识产权</h3>\n<p><strong>5.1 平台权利</strong></p>\n<p>本平台的所有内容，包括但不限于文字、图片、音频、视频、软件、程序代码、界面设计、商标、标识等，均受中华人民共和国著作权法、商标法、专利法等法律法规的保护，归本平台或相关权利人所有。</p>\n<p><strong>5.2 有限许可</strong></p>\n<p>本平台仅授予您个人、非商业性、不可转让、不可转授权的有限使用许可，用于您个人学习目的。未经本平台书面授权，您不得以任何方式使用本平台内容。</p>\n<p><strong>5.3 用户内容</strong></p>\n<p>您在本平台发布的内容（如笔记、评论等），您应保证拥有相应的知识产权或已获得合法授权。本平台有权在平台内展示、使用您发布的内容，但不改变您对原创内容的知识产权。</p>\n\n<h3>第六条 免责声明</h3>\n<p><strong>6.1 服务中断</strong></p>\n<p>因下列原因导致服务中断或无法正常使用，本平台不承担责任：</p>\n<ul>\n  <li>系统升级、维护、检修期间；</li>\n  <li>电信设备故障、网络故障等；</li>\n  <li>地震、洪水、台风等自然灾害；</li>\n  <li>战争、动乱、政府行为、法律法规变化等不可抗力；</li>\n  <li>黑客攻击、计算机病毒等网络安全事件；</li>\n  <li>您的设备、网络或操作不当等原因。</li>\n</ul>\n<p><strong>6.2 内容准确性</strong></p>\n<p>本平台尽力确保题库内容的准确性和时效性，但不对内容的绝对正确性作出保证。题目答案和解析仅供参考，不构成考试结果的承诺。</p>\n<p><strong>6.3 学习效果</strong></p>\n<p>本平台提供学习工具和资源，但不保证用户必然通过考试或达到特定学习效果。学习效果取决于用户个人的努力程度、基础水平等多种因素。</p>\n\n<h3>第七条 协议的变更与终止</h3>\n<p><strong>7.1 协议变更</strong></p>\n<p>本平台有权根据法律法规变化及业务需要修订本协议。修订后的协议将在平台公布，重大变更将以显著方式通知用户。如您不同意修订后的协议，请停止使用本平台服务。</p>\n<p><strong>7.2 服务终止</strong></p>\n<p>在下列情况下，本平台有权终止对您的服务：</p>\n<ul>\n  <li>您违反本协议的约定；</li>\n  <li>您的账户长期未登录使用（超过2年）；</li>\n  <li>本平台基于业务调整决定停止服务；</li>\n  <li>法律法规规定的其他情形。</li>\n</ul>\n\n<h3>第八条 法律适用与争议解决</h3>\n<p><strong>8.1</strong> 本协议的订立、生效、解释、执行及争议解决均适用中华人民共和国法律（不含港澳台地区法律）。</p>\n<p><strong>8.2</strong> 因本协议产生的争议，双方应友好协商解决。协商不成的，任何一方可向本平台所在地有管辖权的人民法院提起诉讼。</p>\n\n<h3>第九条 联系方式</h3>\n<p>如您对本协议有任何疑问，或需要举报违规行为、投诉建议，请通过以下方式联系我们：</p>\n<ul>\n  <li><strong>客服邮箱：</strong>support@t2education.com</li>\n  <li><strong>客服电话：</strong>400-XXX-XXXX（工作日 9:00-18:00）</li>\n  <li><strong>在线客服：</strong>平台内"帮助与反馈"功能</li>\n</ul>\n\n<hr/>\n<p><em>本协议最终解释权归 T2 Education 所有。</em></p>	1.0.0	t	t	2025-11-30 18:47:17.966664	2025-11-30 18:46:48.15912	2025-11-30 18:46:48.15912	\N
deccadad-dbc7-4ebb-91c5-094b432a72e3	privacy_policy	T2 Education 隐私政策	<h2>T2 Education 隐私政策</h2>\n<p><strong>版本号：</strong>1.0.0</p>\n<p><strong>生效日期：</strong>2024年1月1日</p>\n<p><strong>更新日期：</strong>2024年1月1日</p>\n\n<hr/>\n\n<h3>引言</h3>\n<p>T2 Education 医学在职考研在线学习平台（以下简称"本平台"或"我们"）深知个人信息对您的重要性，并会尽全力保护您的个人信息安全可靠。我们致力于维持您对我们的信任，恪守以下原则保护您的个人信息：<strong>权责一致原则、目的明确原则、选择同意原则、最少必要原则、确保安全原则、主体参与原则、公开透明原则</strong>。</p>\n<p>本隐私政策将帮助您了解：</p>\n<ul>\n  <li>我们如何收集和使用您的个人信息</li>\n  <li>我们如何使用 Cookie 和同类技术</li>\n  <li>我们如何共享、转让、公开披露您的个人信息</li>\n  <li>我们如何保护您的个人信息</li>\n  <li>您的权利</li>\n  <li>我们如何处理未成年人的个人信息</li>\n  <li>本政策如何更新</li>\n  <li>如何联系我们</li>\n</ul>\n<p><strong>请您在使用本平台服务前，仔细阅读并充分理解本隐私政策的全部内容。如果您不同意本隐私政策，请不要注册或使用本平台服务。</strong></p>\n\n<h3>第一条 我们如何收集和使用您的个人信息</h3>\n<p>我们会按照如下方式收集您在使用服务时主动提供或因使用服务而产生的信息，用以向您提供服务、优化我们的服务以及保障您的账户安全。</p>\n\n<h4>1.1 账户注册与登录</h4>\n<p>当您注册和登录时，我们需要收集以下信息：</p>\n<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%;">\n  <tr style="background-color: #f5f5f5;">\n    <th>信息类型</th>\n    <th>收集目的</th>\n    <th>是否必须</th>\n  </tr>\n  <tr>\n    <td>用户名</td>\n    <td>创建账户、用户身份识别</td>\n    <td>是</td>\n  </tr>\n  <tr>\n    <td>电子邮箱</td>\n    <td>账户注册验证、密码找回、重要通知</td>\n    <td>是</td>\n  </tr>\n  <tr>\n    <td>密码</td>\n    <td>账户安全验证（加密存储）</td>\n    <td>是</td>\n  </tr>\n  <tr>\n    <td>真实姓名</td>\n    <td>证书颁发、实名认证（如需要）</td>\n    <td>否</td>\n  </tr>\n  <tr>\n    <td>头像</td>\n    <td>个人资料展示</td>\n    <td>否</td>\n  </tr>\n</table>\n\n<h4>1.2 学习服务</h4>\n<p>当您使用本平台学习服务时，我们会收集：</p>\n<ul>\n  <li><strong>学习记录：</strong>答题记录、答题时间、正确率、错题记录等，用于提供学习统计和个性化推荐。</li>\n  <li><strong>学习行为：</strong>科目选择、答题偏好、学习时长等，用于优化学习体验和AI评估分析。</li>\n</ul>\n\n<h4>1.3 支付服务</h4>\n<p>当您购买积分或其他付费服务时，我们会收集：</p>\n<ul>\n  <li><strong>交易信息：</strong>订单号、购买金额、购买时间、支付状态。</li>\n  <li><strong>支付信息：</strong>我们不直接收集您的银行卡号、支付密码等敏感支付信息，这些信息由第三方支付机构（如微信支付、支付宝）安全处理。</li>\n</ul>\n\n<h4>1.4 设备与日志信息</h4>\n<p>为保障服务安全和优化体验，我们会自动收集：</p>\n<ul>\n  <li><strong>设备信息：</strong>设备型号、操作系统版本、浏览器类型、唯一设备标识符。</li>\n  <li><strong>日志信息：</strong>IP地址、访问时间、访问页面、操作记录。</li>\n</ul>\n<p>这些信息用于安全防护、服务优化、故障排查等目的。</p>\n\n<h4>1.5 客服与反馈</h4>\n<p>当您联系客服或提交反馈时，我们会收集您提供的联系方式和问题描述，用于处理您的咨询和投诉。</p>\n\n<h3>第二条 我们如何使用 Cookie 和同类技术</h3>\n<p><strong>2.1 Cookie</strong></p>\n<p>我们使用 Cookie 来记住您的登录状态、偏好设置，以便为您提供更便捷的服务。您可以通过浏览器设置拒绝或管理 Cookie，但这可能影响您使用本平台的某些功能。</p>\n<p><strong>2.2 网站信标和像素标签</strong></p>\n<p>我们可能使用网站信标、像素标签等技术，用于统计用户访问行为，改进我们的服务。</p>\n\n<h3>第三条 我们如何共享、转让、公开披露您的个人信息</h3>\n<p><strong>3.1 共享</strong></p>\n<p>我们不会与任何第三方共享您的个人信息，但以下情况除外：</p>\n<ul>\n  <li><strong>获得您的明确同意后：</strong>经您同意后，我们可能与第三方共享您的信息。</li>\n  <li><strong>法律法规要求：</strong>根据法律法规、法律程序、政府要求或司法裁定必须披露的情况。</li>\n  <li><strong>服务提供商：</strong>为提供服务，我们可能委托第三方服务商处理您的信息（如云服务、支付服务），但他们仅能按照我们的指示处理，并受严格的保密约束。</li>\n</ul>\n<p><strong>3.2 转让</strong></p>\n<p>除非获得您的明确同意，或因业务合并、收购、资产转让等原因，我们不会将您的信息转让给第三方。</p>\n<p><strong>3.3 公开披露</strong></p>\n<p>我们不会公开披露您的个人信息，除非获得您的明确同意或法律法规要求。</p>\n\n<h3>第四条 我们如何保护您的个人信息</h3>\n<p><strong>4.1 安全措施</strong></p>\n<p>我们采取以下措施保护您的个人信息安全：</p>\n<ul>\n  <li><strong>数据加密：</strong>使用 HTTPS 协议传输数据，敏感信息（如密码）采用加密存储。</li>\n  <li><strong>访问控制：</strong>严格限制员工访问用户数据的权限，仅授权必要人员在必要时访问。</li>\n  <li><strong>安全审计：</strong>定期进行安全评估和漏洞扫描，及时修复安全问题。</li>\n  <li><strong>数据备份：</strong>定期备份数据，防止数据丢失。</li>\n</ul>\n<p><strong>4.2 安全事件处理</strong></p>\n<p>如发生个人信息安全事件，我们将按照法律法规要求，及时向您告知事件情况、可能的影响、已采取的措施等。</p>\n\n<h3>第五条 您的权利</h3>\n<p>根据《中华人民共和国个人信息保护法》等法律法规，您对您的个人信息享有以下权利：</p>\n<p><strong>5.1 查阅权</strong></p>\n<p>您有权查阅您的个人信息，可通过账户设置页面查看您的基本资料、学习记录等。</p>\n<p><strong>5.2 更正权</strong></p>\n<p>当您发现我们处理的个人信息有错误时，您有权要求我们更正。</p>\n<p><strong>5.3 删除权</strong></p>\n<p>在以下情况下，您可以要求我们删除您的个人信息：</p>\n<ul>\n  <li>处理目的已实现、无法实现或不再必要；</li>\n  <li>我们停止提供服务或服务期限届满；</li>\n  <li>您撤回同意；</li>\n  <li>我们违反法律法规或协议处理个人信息。</li>\n</ul>\n<p><strong>5.4 撤回同意权</strong></p>\n<p>您可以通过注销账户等方式撤回对我们收集和处理您个人信息的同意。</p>\n<p><strong>5.5 注销账户</strong></p>\n<p>您可以通过账户设置或联系客服申请注销账户。注销后，我们将停止为您提供服务，并根据法律法规要求删除或匿名化处理您的个人信息。</p>\n<p><strong>5.6 获取副本</strong></p>\n<p>您有权获取您的个人信息副本，可通过联系客服申请。</p>\n\n<h3>第六条 我们如何处理未成年人的个人信息</h3>\n<p><strong>6.1</strong> 本平台主要面向成年用户。如果您是未满18周岁的未成年人，请在监护人的指导下阅读本隐私政策，并在监护人同意后使用本平台服务。</p>\n<p><strong>6.2</strong> 如果您是未满14周岁的儿童，请不要注册本平台账户或提供任何个人信息。</p>\n<p><strong>6.3</strong> 如果我们发现在未获得监护人同意的情况下收集了未成年人的个人信息，我们将尽快删除相关信息。</p>\n\n<h3>第七条 本政策如何更新</h3>\n<p><strong>7.1</strong> 我们可能会根据法律法规变化、业务发展需要更新本隐私政策。</p>\n<p><strong>7.2</strong> 对于重大变更，我们会在生效前通过平台公告、弹窗提示、邮件等方式通知您。</p>\n<p><strong>7.3</strong> 如果您不同意更新后的政策，请停止使用本平台服务。继续使用即表示您同意更新后的政策。</p>\n\n<h3>第八条 如何联系我们</h3>\n<p>如果您对本隐私政策有任何疑问、意见或建议，或需要行使您的个人信息权利，请通过以下方式联系我们：</p>\n<ul>\n  <li><strong>邮箱：</strong>privacy@t2education.com</li>\n  <li><strong>电话：</strong>400-XXX-XXXX（工作日 9:00-18:00）</li>\n  <li><strong>地址：</strong>[公司注册地址]</li>\n</ul>\n<p>我们将在15个工作日内回复您的请求。</p>\n\n<h3>第九条 适用法律与争议解决</h3>\n<p><strong>9.1</strong> 本隐私政策的订立、效力、解释及争议解决均适用中华人民共和国法律。</p>\n<p><strong>9.2</strong> 如发生争议，双方应友好协商解决；协商不成的，任何一方可向本平台所在地有管辖权的人民法院提起诉讼。</p>\n\n<hr/>\n<p><em>感谢您信任并使用 T2 Education！我们将持续努力保护您的个人信息安全。</em></p>	1.0.0	t	t	2025-11-30 18:47:17.983503	2025-11-30 18:46:48.15912	2025-11-30 18:46:48.15912	\N
a56fe145-056d-4963-8c7d-cb09c403293a	payment_service	T2 Education 付费服务协议	<h2>T2 Education 付费服务协议</h2>\n<p><strong>版本号：</strong>1.0.0</p>\n<p><strong>生效日期：</strong>2024年1月1日</p>\n<p><strong>更新日期：</strong>2024年1月1日</p>\n\n<hr/>\n\n<h3>特别提示</h3>\n<p style="background-color: #fff3cd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffc107;">\n<strong>重要声明：</strong>在您购买本平台任何付费服务之前，请您务必仔细阅读本协议全部内容。<strong>本平台提供的积分、会员等均为虚拟商品/服务，一经购买成功，除法律法规规定的情形外，不支持退款。</strong>点击"同意并支付"即表示您已充分理解并同意本协议。\n</p>\n\n<h3>第一条 服务说明</h3>\n<p><strong>1.1 积分服务</strong></p>\n<p>积分是本平台的虚拟权益凭证，用户可通过购买获得积分，用于解锁和使用平台的付费功能。</p>\n<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%;">\n  <tr style="background-color: #f5f5f5;">\n    <th>功能</th>\n    <th>积分消耗</th>\n    <th>说明</th>\n  </tr>\n  <tr>\n    <td>答题练习</td>\n    <td>1积分/题</td>\n    <td>每完成一道题目消耗1积分</td>\n  </tr>\n  <tr>\n    <td>AI智能评估</td>\n    <td>10积分/次</td>\n    <td>每次生成AI学习评估报告消耗10积分</td>\n  </tr>\n  <tr>\n    <td>错题回顾</td>\n    <td>免费</td>\n    <td>回顾已有错题不消耗积分</td>\n  </tr>\n</table>\n<p><strong>1.2 积分套餐</strong></p>\n<p>本平台提供多种积分套餐供您选择，具体套餐内容、价格以购买页面展示为准。</p>\n<p><strong>1.3 积分有效期</strong></p>\n<p>购买的积分自购买之日起<strong>永久有效</strong>，不设有效期限制。但若您的账户被封禁或注销，剩余积分将无法使用。</p>\n\n<h3>第二条 购买与支付</h3>\n<p><strong>2.1 购买流程</strong></p>\n<ol>\n  <li>登录您的 T2 Education 账户；</li>\n  <li>选择需要购买的积分套餐；</li>\n  <li>阅读并同意本《付费服务协议》；</li>\n  <li>选择支付方式并完成支付；</li>\n  <li>支付成功后，积分将即时到账。</li>\n</ol>\n<p><strong>2.2 支付方式</strong></p>\n<p>本平台支持以下支付方式：</p>\n<ul>\n  <li>微信支付</li>\n  <li>支付宝</li>\n  <li>银联支付</li>\n  <li>其他本平台接入的支付渠道</li>\n</ul>\n<p><strong>2.3 支付安全</strong></p>\n<p>所有支付操作均通过具有合法资质的第三方支付机构完成，本平台不直接获取您的银行卡号、支付密码等敏感信息。请您在支付时注意保护个人信息安全。</p>\n<p><strong>2.4 订单查询</strong></p>\n<p>您可以在账户中心的"订单记录"中查看所有购买记录，包括订单号、购买时间、支付金额、积分数量等信息。</p>\n\n<h3>第三条 退款政策</h3>\n<p style="background-color: #f8d7da; padding: 15px; border-radius: 8px; border-left: 4px solid #dc3545;">\n<strong>⚠️ 重要提示：</strong>根据《中华人民共和国消费者权益保护法》第二十五条规定，在线提供的数字化商品不适用七日无理由退货。本平台提供的积分属于虚拟商品，<strong>一经购买成功，除以下情形外，不支持退款</strong>。\n</p>\n<p><strong>3.1 可退款情形</strong></p>\n<p>仅在以下情况下，您可以申请退款：</p>\n<ul>\n  <li><strong>重复购买：</strong>因技术故障导致同一订单重复扣款，多扣部分可申请退款。</li>\n  <li><strong>支付异常：</strong>支付成功但积分未到账，经核实确认后可申请退款或补发积分。</li>\n  <li><strong>平台原因：</strong>因本平台原因导致您无法正常使用已购买的服务，可按实际情况协商退款。</li>\n</ul>\n<p><strong>3.2 不予退款情形</strong></p>\n<ul>\n  <li>积分已部分或全部使用；</li>\n  <li>用户自身原因导致无法使用（如账户被封禁、忘记密码等）；</li>\n  <li>购买时间超过7天且积分未使用；</li>\n  <li>通过非本平台官方渠道购买；</li>\n  <li>使用优惠券、促销活动购买的订单（以具体活动规则为准）；</li>\n  <li>用户违反《用户服务协议》相关规定。</li>\n</ul>\n<p><strong>3.3 退款申请</strong></p>\n<ol>\n  <li>如符合退款条件，请在购买后<strong>7个工作日内</strong>联系客服申请；</li>\n  <li>提供订单号、支付凭证、退款原因等信息；</li>\n  <li>客服将在收到申请后<strong>3个工作日内</strong>完成审核；</li>\n  <li>审核通过后，退款将在<strong>5-10个工作日内</strong>原路退回您的支付账户。</li>\n</ol>\n\n<h3>第四条 积分使用规则</h3>\n<p><strong>4.1 积分性质</strong></p>\n<ul>\n  <li>积分仅可在本平台内使用，不可兑换现金；</li>\n  <li>积分不可转让、赠送给其他用户；</li>\n  <li>积分不可跨账户使用。</li>\n</ul>\n<p><strong>4.2 积分消费</strong></p>\n<ul>\n  <li>每次使用付费功能前，系统将提示所需积分数量；</li>\n  <li>确认后将自动扣除相应积分，扣除后不可撤销；</li>\n  <li>积分余额不足时，需先充值后方可使用付费功能。</li>\n</ul>\n<p><strong>4.3 积分查询</strong></p>\n<p>您可以在账户中心查看当前积分余额和积分消费明细。</p>\n\n<h3>第五条 优惠活动</h3>\n<p><strong>5.1 促销活动</strong></p>\n<p>本平台可能不定期推出积分优惠活动，具体规则以活动页面公告为准。</p>\n<p><strong>5.2 优惠券</strong></p>\n<ul>\n  <li>优惠券需在有效期内使用，过期作废；</li>\n  <li>优惠券不可兑换现金，不可与其他优惠叠加使用（另有说明除外）；</li>\n  <li>使用优惠券购买的订单发生退款时，优惠券不予退还。</li>\n</ul>\n\n<h3>第六条 发票开具</h3>\n<p><strong>6.1</strong> 您可以在完成支付后申请开具电子发票。</p>\n<p><strong>6.2</strong> 发票内容为"技术服务费"或"信息服务费"。</p>\n<p><strong>6.3</strong> 请在订单完成后<strong>30日内</strong>申请开票，逾期可能无法开具。</p>\n<p><strong>6.4</strong> 已开具发票的订单申请退款时，需先退回发票。</p>\n\n<h3>第七条 知识产权</h3>\n<p><strong>7.1</strong> 购买积分后，您获得使用本平台付费服务的权利，但不获得任何内容的知识产权。</p>\n<p><strong>7.2</strong> 您不得将通过付费服务获取的题目、解析、评估报告等内容用于商业目的或分享给第三方。</p>\n\n<h3>第八条 责任限制</h3>\n<p><strong>8.1</strong> 本平台尽力确保服务的稳定性和可用性，但不对以下情况承担责任：</p>\n<ul>\n  <li>因不可抗力导致的服务中断；</li>\n  <li>因第三方支付机构原因导致的支付失败或延迟；</li>\n  <li>因用户自身原因导致的损失（如密码泄露、操作失误等）。</li>\n</ul>\n<p><strong>8.2</strong> 在法律允许的最大范围内，本平台对因使用付费服务产生的任何间接、偶然、特殊或后果性损失不承担责任。</p>\n\n<h3>第九条 协议变更</h3>\n<p><strong>9.1</strong> 本平台有权根据法律法规变化及业务需要修订本协议。</p>\n<p><strong>9.2</strong> 重大变更将提前<strong>7日</strong>通过平台公告、站内消息等方式通知用户。</p>\n<p><strong>9.3</strong> 如您不同意变更后的协议，请停止购买付费服务；继续购买即表示同意变更后的协议。</p>\n\n<h3>第十条 法律适用与争议解决</h3>\n<p><strong>10.1</strong> 本协议适用中华人民共和国法律。</p>\n<p><strong>10.2</strong> 如发生争议，双方应友好协商解决；协商不成的，任何一方可向本平台所在地有管辖权的人民法院提起诉讼。</p>\n\n<h3>第十一条 联系我们</h3>\n<p>如您对本协议或付费服务有任何疑问，请通过以下方式联系我们：</p>\n<ul>\n  <li><strong>客服邮箱：</strong>payment@t2education.com</li>\n  <li><strong>客服电话：</strong>400-XXX-XXXX（工作日 9:00-18:00）</li>\n  <li><strong>在线客服：</strong>平台内"帮助与反馈"功能</li>\n</ul>\n\n<hr/>\n<p style="text-align: center; color: #666;">\n<em>感谢您选择 T2 Education！祝您学习顺利，考试成功！</em>\n</p>	1.0.0	t	t	2025-11-30 18:47:17.984571	2025-11-30 18:47:08.984282	2025-11-30 18:47:08.984282	\N
\.


--
-- Data for Name: ai_evaluations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ai_evaluations (id, user_id, weak_points, suggestions, status, points_cost, completed_at, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: answers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.answers (id, user_id, question_id, user_answer, is_correct, time_spent, points_cost, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.migrations (id, "timestamp", name) FROM stdin;
1	1764426156000	InitialSchema1764426156000
2	1764500000000	AddAgreements1764500000000
3	1732960000000	AddPointsSystem1732960000000
9	1764583198663	CreatePointsPackagesTable1764583198663
10	1764583198664	CreatePaymentOrdersTable1764583198664
11	1764583198665	CreatePaymentNotificationsTable1764583198665
12	1764583198666	CreatePaymentRefundsTable1764583198666
13	1764583198667	SeedPointsPackages1764583198667
14	1764426157000	AddPointsSystem1764426157000
15	1764746886906	ReplaceWechatWithGenericPaymentFields1764746886906
16	1764754436944	RemovePaymentTypeColumn1764754436944
17	1764759690513	AddDeletedAtToPaymentOrders1764759690513
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.orders (id, order_no, user_id, type, amount, points, status, payment_method, transaction_no, paid_at, cancelled_at, refunded_at, remark, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: payment_notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payment_notifications (id, order_id, notification_type, raw_data, signature, is_verified, is_processed, processed_at, error_message, created_at) FROM stdin;
\.


--
-- Data for Name: payment_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payment_orders (id, order_no, user_id, package_id, package_snapshot, amount, points, is_first_charge, payment_method, status, paid_at, expired_at, cancelled_at, refunded_at, created_at, updated_at, third_party_order_no, payment_url, qrcode_url, deleted_at) FROM stdin;
019ae3e9-f8ac-7028-a65e-a8b646dee710	ORD019AE3E9F8A5731F9C6E54A32B1E0E33	019ad467-ab2e-7426-8514-58c0d5161ece	d0c64e76-c4a1-42b3-8acf-ee03493edb06	{"name": "体验包", "price": 6, "basePoints": 60, "bonusPoints": 0, "totalPoints": 60, "firstChargeDouble": false}	6.00	60	t	alipay	pending	\N	2025-12-03 19:27:32.934	\N	\N	2025-12-03 19:12:32.93954	2025-12-03 19:12:33.210438	2025120319123363477	https://pay.clouddreamai.com/pay/submit/2025120319123363477/	\N	\N
019ae3ea-fc4c-73ed-b203-f609ba96fad4	ORD019AE3EAFC4B74BD94497974F0EF4C46	019ad467-ab2e-7426-8514-58c0d5161ece	d0c64e76-c4a1-42b3-8acf-ee03493edb06	{"name": "体验包", "price": 6, "basePoints": 60, "bonusPoints": 0, "totalPoints": 60, "firstChargeDouble": false}	6.00	60	t	wechat	pending	\N	2025-12-03 19:28:39.403	\N	\N	2025-12-03 19:13:39.404472	2025-12-03 19:13:39.933005	2025120319133957386	\N	weixin://wxpay/bizpayurl?pr=AwnHxpZz1	\N
019ae3eb-0868-7088-ae30-2e5826863f2b	ORD019AE3EB08677681B3E9F07CCB470350	019ad467-ab2e-7426-8514-58c0d5161ece	d0c64e76-c4a1-42b3-8acf-ee03493edb06	{"name": "体验包", "price": 6, "basePoints": 60, "bonusPoints": 0, "totalPoints": 60, "firstChargeDouble": false}	6.00	60	t	wechat	pending	\N	2025-12-03 19:28:42.503	\N	\N	2025-12-03 19:13:42.504779	2025-12-03 19:13:43.003535	2025120319134263933	\N	weixin://wxpay/bizpayurl?pr=MHxtJl8z3	\N
019ae3ee-965c-717d-a80d-dcfaf4d0f38d	ORD019AE3EE965970FBA93808CD3160DE93	019ad467-ab2e-7426-8514-58c0d5161ece	d0c64e76-c4a1-42b3-8acf-ee03493edb06	{"name": "体验包", "price": 6, "basePoints": 60, "bonusPoints": 0, "totalPoints": 60, "firstChargeDouble": false}	6.00	60	t	wechat	pending	\N	2025-12-03 19:32:35.449	\N	\N	2025-12-03 19:17:35.451514	2025-12-03 19:17:36.08286	2025120319173580123	\N	weixin://wxpay/bizpayurl?pr=0Gw1hhUz3	\N
019ae3f1-deb0-732f-be23-08b4c58653fc	ORD019AE3F1DEAD76269F12253E78F27668	019ad467-ab2e-7426-8514-58c0d5161ece	9fac8f7a-d695-4939-8332-4d73d51f8f07	{"name": "学霸包", "price": 328, "basePoints": 3280, "bonusPoints": 1312, "totalPoints": 4592, "firstChargeDouble": true}	328.00	9184	t	wechat	pending	\N	2025-12-03 19:36:10.574	\N	\N	2025-12-03 19:21:10.576055	2025-12-03 19:21:11.071966	2025120319211065334	\N	weixin://wxpay/bizpayurl?pr=E6A49Czz3	\N
019ae3f1-eba0-769e-b697-1ab3ed992666	ORD019AE3F1EB9F70219D5B8576F3F4DC6A	019ad467-ab2e-7426-8514-58c0d5161ece	9fac8f7a-d695-4939-8332-4d73d51f8f07	{"name": "学霸包", "price": 328, "basePoints": 3280, "bonusPoints": 1312, "totalPoints": 4592, "firstChargeDouble": true}	328.00	9184	t	alipay	pending	\N	2025-12-03 19:36:13.887	\N	\N	2025-12-03 19:21:13.888567	2025-12-03 19:21:14.004772	2025120319211419517	https://pay.clouddreamai.com/pay/submit/2025120319211419517/	\N	\N
019ae410-008a-7455-9481-fb0d6fcecbfc	ORD019AE41000877689BF64C1FFA142124A	019ad467-ab2e-7426-8514-58c0d5161ece	d0c64e76-c4a1-42b3-8acf-ee03493edb06	{"name": "体验包", "price": 6, "basePoints": 60, "bonusPoints": 0, "totalPoints": 60, "firstChargeDouble": false}	6.00	60	t	alipay	pending	\N	2025-12-03 20:09:05.319	\N	\N	2025-12-03 19:54:05.32222	2025-12-03 19:54:05.461087	2025120319540514195	https://pay.clouddreamai.com/pay/submit/2025120319540514195/	\N	\N
019ae410-1217-7078-89f4-ba0e9479e6ae	ORD019AE410121673BF8C104411F16C7D08	019ad467-ab2e-7426-8514-58c0d5161ece	d0c64e76-c4a1-42b3-8acf-ee03493edb06	{"name": "体验包", "price": 6, "basePoints": 60, "bonusPoints": 0, "totalPoints": 60, "firstChargeDouble": false}	6.00	60	t	wechat	pending	\N	2025-12-03 20:09:09.814	\N	\N	2025-12-03 19:54:09.815246	2025-12-03 19:54:10.221082	2025120319540958311	\N	weixin://wxpay/bizpayurl?pr=iKhwN6Vz1	\N
\.


--
-- Data for Name: payment_refunds; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payment_refunds (id, order_id, refund_no, refund_amount, refund_points, reason, status, wechat_refund_id, operator_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: points_accounts; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.points_accounts (id, user_id, balance, total_earned, total_spent, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: points_packages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.points_packages (id, name, price, base_points, bonus_points, total_points, first_charge_double, is_recommended, is_hot, sort_order, is_active, created_at, updated_at, deleted_at) FROM stdin;
d0c64e76-c4a1-42b3-8acf-ee03493edb06	体验包	6.00	60	0	60	f	f	f	10	t	2025-12-01 19:41:34.411615	2025-12-01 19:41:34.411615	\N
1e1a25d7-11c5-4e83-a4b5-43d5083cc8c3	月卡套餐	30.00	300	30	330	f	t	f	20	t	2025-12-01 19:41:34.411615	2025-12-01 19:41:34.411615	\N
e8ddb33b-9da6-49dc-870d-81a083582411	进阶包	98.00	980	198	1178	t	f	f	30	t	2025-12-01 19:41:34.411615	2025-12-01 19:41:34.411615	\N
49ce68df-8a27-4735-847f-dddea2b6a57a	精英包	198.00	1980	598	2578	t	f	f	40	t	2025-12-01 19:41:34.411615	2025-12-01 19:41:34.411615	\N
9fac8f7a-d695-4939-8332-4d73d51f8f07	学霸包	328.00	3280	1312	4592	t	f	f	50	t	2025-12-01 19:41:34.411615	2025-12-01 19:41:34.411615	\N
61187e12-488f-4a06-bd96-8770d1c4ae18	至尊包	648.00	6480	3240	9720	t	f	t	60	t	2025-12-01 19:41:34.411615	2025-12-01 19:41:34.411615	\N
\.


--
-- Data for Name: points_transactions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.points_transactions (id, user_id, type, amount, balance, status, description, related_id, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: questions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.questions (id, subject_id, type, content, options, answer, explanation, difficulty, answer_count, correct_count, source_file, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: subjects; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.subjects (id, name, description, question_count, is_active, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: user_agreement_signatures; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_agreement_signatures (id, user_id, agreement_id, signature_type, related_order_id, ip_address, user_agent, signed_at, created_at, updated_at, deleted_at) FROM stdin;
019ad465-0f06-7176-a468-54c7ee231ca0	019ad465-0ef5-710d-b1d6-b4343366c2e3	0ccbc3ac-454c-4821-bdbe-b3d673291468	registration	\N	::1	curl/8.7.1	2025-11-30 18:53:04.030906	2025-11-30 18:53:04.030906	2025-11-30 18:53:04.030906	\N
019ad465-0f06-7176-a468-5b20a0d22e7e	019ad465-0ef5-710d-b1d6-b4343366c2e3	deccadad-dbc7-4ebb-91c5-094b432a72e3	registration	\N	::1	curl/8.7.1	2025-11-30 18:53:04.030906	2025-11-30 18:53:04.030906	2025-11-30 18:53:04.030906	\N
019ad467-ab37-7270-a09a-4ef89ff96cf1	019ad467-ab2e-7426-8514-58c0d5161ece	0ccbc3ac-454c-4821-bdbe-b3d673291468	registration	\N	::1	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36	2025-11-30 18:55:55.07995	2025-11-30 18:55:55.07995	2025-11-30 18:55:55.07995	\N
019ad467-ab37-7270-a09a-5030af07c983	019ad467-ab2e-7426-8514-58c0d5161ece	deccadad-dbc7-4ebb-91c5-094b432a72e3	registration	\N	::1	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36	2025-11-30 18:55:55.07995	2025-11-30 18:55:55.07995	2025-11-30 18:55:55.07995	\N
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, username, email, password, role, status, full_name, avatar, last_login_at, created_at, updated_at, deleted_at) FROM stdin;
019ad465-0ef5-710d-b1d6-b4343366c2e3	testuser003	testuser003@test.com	$2b$10$3OG/NeJl0Nir0TXYkbRXOOs9pgS024E3FKUYQ4v41rIN7ZgffdZN2	student	active	\N	\N	2025-11-30 18:53:14.7	2025-11-30 18:53:04.117227	2025-11-30 18:53:14.702016	\N
019ad467-ab2e-7426-8514-58c0d5161ece	123	1908641096@qq.com	$2b$10$dAEfDomx2griXVZJEYQ88uEDTBigHf0ZdvscHfwFbWnXT8KP/GOpC	student	active	\N	\N	2025-12-03 19:53:59.376	2025-11-30 18:55:55.182147	2025-12-03 19:53:59.378193	\N
\.


--
-- Data for Name: wrong_questions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.wrong_questions (id, user_id, question_id, wrong_count, last_wrong_at, is_mastered, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Name: migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.migrations_id_seq', 17, true);


--
-- Name: payment_notifications PK_082d8f71d8c4cbd34419f866313; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_notifications
    ADD CONSTRAINT "PK_082d8f71d8c4cbd34419f866313" PRIMARY KEY (id);


--
-- Name: payment_orders PK_158dd178010c39759305293a149; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_orders
    ADD CONSTRAINT "PK_158dd178010c39759305293a149" PRIMARY KEY (id);


--
-- Name: migrations PK_8c82d7f526340ab734260ea46be; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.migrations
    ADD CONSTRAINT "PK_8c82d7f526340ab734260ea46be" PRIMARY KEY (id);


--
-- Name: agreements PK_agreements; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agreements
    ADD CONSTRAINT "PK_agreements" PRIMARY KEY (id);


--
-- Name: ai_evaluations PK_ai_evaluations; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_evaluations
    ADD CONSTRAINT "PK_ai_evaluations" PRIMARY KEY (id);


--
-- Name: answers PK_answers; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.answers
    ADD CONSTRAINT "PK_answers" PRIMARY KEY (id);


--
-- Name: payment_refunds PK_c33fe9426d69e3d60080c7d2f06; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_refunds
    ADD CONSTRAINT "PK_c33fe9426d69e3d60080c7d2f06" PRIMARY KEY (id);


--
-- Name: points_packages PK_c580d80579d265690c6ca5a3ff5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_packages
    ADD CONSTRAINT "PK_c580d80579d265690c6ca5a3ff5" PRIMARY KEY (id);


--
-- Name: orders PK_orders; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "PK_orders" PRIMARY KEY (id);


--
-- Name: points_accounts PK_points_accounts; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_accounts
    ADD CONSTRAINT "PK_points_accounts" PRIMARY KEY (id);


--
-- Name: points_transactions PK_points_transactions; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_transactions
    ADD CONSTRAINT "PK_points_transactions" PRIMARY KEY (id);


--
-- Name: questions PK_questions; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT "PK_questions" PRIMARY KEY (id);


--
-- Name: subjects PK_subjects; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT "PK_subjects" PRIMARY KEY (id);


--
-- Name: user_agreement_signatures PK_user_agreement_signatures; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_agreement_signatures
    ADD CONSTRAINT "PK_user_agreement_signatures" PRIMARY KEY (id);


--
-- Name: users PK_users; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "PK_users" PRIMARY KEY (id);


--
-- Name: wrong_questions PK_wrong_questions; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wrong_questions
    ADD CONSTRAINT "PK_wrong_questions" PRIMARY KEY (id);


--
-- Name: payment_refunds UQ_35175cde68c765c82603c2ad4e9; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_refunds
    ADD CONSTRAINT "UQ_35175cde68c765c82603c2ad4e9" UNIQUE (refund_no);


--
-- Name: payment_orders UQ_c01772865d67627592ca58f864a; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_orders
    ADD CONSTRAINT "UQ_c01772865d67627592ca58f864a" UNIQUE (order_no);


--
-- Name: orders UQ_orders_order_no; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "UQ_orders_order_no" UNIQUE (order_no);


--
-- Name: points_accounts UQ_points_accounts_user; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_accounts
    ADD CONSTRAINT "UQ_points_accounts_user" UNIQUE (user_id);


--
-- Name: subjects UQ_subjects_name; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT "UQ_subjects_name" UNIQUE (name);


--
-- Name: users UQ_users_email; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "UQ_users_email" UNIQUE (email);


--
-- Name: users UQ_users_username; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "UQ_users_username" UNIQUE (username);


--
-- Name: wrong_questions UQ_wrong_questions_user_question; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wrong_questions
    ADD CONSTRAINT "UQ_wrong_questions_user_question" UNIQUE (user_id, question_id);


--
-- Name: IDX_agreements_code_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_agreements_code_active" ON public.agreements USING btree (code, is_active);


--
-- Name: IDX_agreements_code_version; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "IDX_agreements_code_version" ON public.agreements USING btree (code, version);


--
-- Name: IDX_ai_evaluations_user_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_ai_evaluations_user_created" ON public.ai_evaluations USING btree (user_id, created_at);


--
-- Name: IDX_answers_user_question; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_answers_user_question" ON public.answers USING btree (user_id, question_id);


--
-- Name: IDX_orders_order_no; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX "IDX_orders_order_no" ON public.orders USING btree (order_no);


--
-- Name: IDX_orders_user_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_orders_user_created" ON public.orders USING btree (user_id, created_at);


--
-- Name: IDX_points_accounts_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_points_accounts_user" ON public.points_accounts USING btree (user_id);


--
-- Name: IDX_points_transactions_user_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_points_transactions_user_created" ON public.points_transactions USING btree (user_id, created_at);


--
-- Name: IDX_questions_subject_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_questions_subject_id" ON public.questions USING btree (subject_id);


--
-- Name: IDX_signatures_user_agreement; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_signatures_user_agreement" ON public.user_agreement_signatures USING btree (user_id, agreement_id);


--
-- Name: IDX_signatures_user_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_signatures_user_type" ON public.user_agreement_signatures USING btree (user_id, signature_type);


--
-- Name: IDX_subjects_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_subjects_name" ON public.subjects USING btree (name);


--
-- Name: IDX_users_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_users_email" ON public.users USING btree (email);


--
-- Name: IDX_users_username; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_users_username" ON public.users USING btree (username);


--
-- Name: IDX_wrong_questions_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_wrong_questions_user" ON public.wrong_questions USING btree (user_id);


--
-- Name: idx_payment_notifications_order_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_notifications_order_id ON public.payment_notifications USING btree (order_id);


--
-- Name: idx_payment_orders_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_orders_created_at ON public.payment_orders USING btree (created_at);


--
-- Name: idx_payment_orders_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_orders_status ON public.payment_orders USING btree (status);


--
-- Name: idx_payment_orders_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_orders_user_id ON public.payment_orders USING btree (user_id);


--
-- Name: idx_payment_refunds_order_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_refunds_order_id ON public.payment_refunds USING btree (order_id);


--
-- Name: idx_payment_refunds_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_refunds_status ON public.payment_refunds USING btree (status);


--
-- Name: idx_points_packages_sort_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_points_packages_sort_active ON public.points_packages USING btree (sort_order, is_active);


--
-- Name: ai_evaluations FK_ai_evaluations_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_evaluations
    ADD CONSTRAINT "FK_ai_evaluations_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: answers FK_answers_question; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.answers
    ADD CONSTRAINT "FK_answers_question" FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE;


--
-- Name: answers FK_answers_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.answers
    ADD CONSTRAINT "FK_answers_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: orders FK_orders_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT "FK_orders_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: points_accounts FK_points_accounts_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_accounts
    ADD CONSTRAINT "FK_points_accounts_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: points_transactions FK_points_transactions_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.points_transactions
    ADD CONSTRAINT "FK_points_transactions_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: questions FK_questions_subject; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT "FK_questions_subject" FOREIGN KEY (subject_id) REFERENCES public.subjects(id) ON DELETE CASCADE;


--
-- Name: user_agreement_signatures FK_signatures_agreement; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_agreement_signatures
    ADD CONSTRAINT "FK_signatures_agreement" FOREIGN KEY (agreement_id) REFERENCES public.agreements(id) ON DELETE RESTRICT;


--
-- Name: user_agreement_signatures FK_signatures_order; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_agreement_signatures
    ADD CONSTRAINT "FK_signatures_order" FOREIGN KEY (related_order_id) REFERENCES public.orders(id) ON DELETE SET NULL;


--
-- Name: user_agreement_signatures FK_signatures_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_agreement_signatures
    ADD CONSTRAINT "FK_signatures_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: wrong_questions FK_wrong_questions_question; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wrong_questions
    ADD CONSTRAINT "FK_wrong_questions_question" FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE;


--
-- Name: wrong_questions FK_wrong_questions_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.wrong_questions
    ADD CONSTRAINT "FK_wrong_questions_user" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payment_notifications fk_payment_notifications_order; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_notifications
    ADD CONSTRAINT fk_payment_notifications_order FOREIGN KEY (order_id) REFERENCES public.payment_orders(id) ON DELETE CASCADE;


--
-- Name: payment_orders fk_payment_orders_package; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_orders
    ADD CONSTRAINT fk_payment_orders_package FOREIGN KEY (package_id) REFERENCES public.points_packages(id) ON DELETE RESTRICT;


--
-- Name: payment_orders fk_payment_orders_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_orders
    ADD CONSTRAINT fk_payment_orders_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payment_refunds fk_payment_refunds_operator; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_refunds
    ADD CONSTRAINT fk_payment_refunds_operator FOREIGN KEY (operator_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payment_refunds fk_payment_refunds_order; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_refunds
    ADD CONSTRAINT fk_payment_refunds_order FOREIGN KEY (order_id) REFERENCES public.payment_orders(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict BbLuUT4SxGuqj34wC8xVKlCTenv8I0lxWkQwDYJJddGPaZi5CPNLPrHfvdvOOgJ

