import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'
import {
  albumMetaValidator,
  articleAuthorValidator,
  articleSectionTypeValidator,
  articleSidebarLinkValidator,
  bookMetaValidator,
  bookShopValidator,
  articleSourceValidator,
  cityValidator,
  cloudinaryAudioValidator,
  cloudinaryImageValidator,
  containerItemKindValidator,
  containerItemValidator,
  contentStatusValidator,
  contentTypeValidator,
  externalContentValidator,
  indexSectionValidator,
} from './validators'

export default defineSchema({
  users: defineTable({
    username: v.string(),
    imageUrl: v.string(),
    clerkId: v.string(),
    email: v.string(),
  })
    .index('by_email', ['email'])
    .index('by_clerkId', ['clerkId']),

  requests: defineTable({
    sender: v.id('users'),
    receiver: v.id('users'),
  })
    .index('by_receiver', ['receiver'])
    .index('by_receiver_sender', ['receiver', 'sender']),
  friends: defineTable({
    user1: v.id('users'),
    user2: v.id('users'),
    conversationId: v.id('conversations'),
  })
    .index('by_user1', ['user1'])
    .index('by_user2', ['user2'])
    .index('by_conversationId', ['conversationId']),
  conversations: defineTable({
    name: v.optional(v.string()),
    isGroup: v.boolean(),
    lastMessageId: v.optional(v.id('messages')),
  }),
  conversationMembers: defineTable({
    memberId: v.id('users'),
    conversationId: v.id('conversations'),
    lastSeenMessage: v.optional(v.id('messages')),
  })
    .index('by_memberId', ['memberId'])
    .index('by_conversationId', ['conversationId'])
    .index('by_memberId_conversationId', ['memberId', 'conversationId']),
  messages: defineTable({
    senderId: v.id('users'),
    conversationId: v.id('conversations'),
    type: v.string(),
    content: v.array(v.string()),
  }).index('by_conversationId', ['conversationId']),
  events: defineTable({
    userId: v.id('users'),
    title: v.string(),
    start: v.string(),
    end: v.string(),
    description: v.optional(v.string()),
    allDay: v.optional(v.boolean()),
    alertTime: v.optional(v.string()),
  }).index('by_userId', ['userId']),
  savedContent: defineTable({
    userId: v.id('users'),
    contentId: v.string(),
    contentType: contentTypeValidator,
    external: v.optional(externalContentValidator),
  })
    .index('by_user', ['userId'])
    .index('by_user_content', ['userId', 'contentId']),
  pinnedContent: defineTable({
    userId: v.id('users'),
    contentId: v.string(),
    contentType: contentTypeValidator,
    external: v.optional(externalContentValidator),
    pinnedAt: v.number(),
  })
    .index('by_user', ['userId'])
    .index('by_user_content', ['userId', 'contentId'])
    .index('by_pinnedAt', ['pinnedAt']),
  contentLists: defineTable({
    userId: v.id('users'),
    name: v.string(),
  })
    .index('by_user', ['userId'])
    .index('by_user_name', ['userId', 'name']),
  listedContent: defineTable({
    userId: v.id('users'),
    listId: v.id('contentLists'),
    contentId: v.string(),
    contentType: contentTypeValidator,
    external: v.optional(externalContentValidator),
  })
    .index('by_user', ['userId'])
    .index('by_list', ['listId'])
    .index('by_list_content', ['listId', 'contentId']),
  history: defineTable({
    userId: v.id('users'),
    articleId: v.string(),
    visitedAt: v.number(),
  })
    .index('by_user', ['userId'])
    .index('by_visitedAt', ['visitedAt']),
  indexNodes: defineTable({
    section: indexSectionValidator,
    parentId: v.optional(v.id('indexNodes')),
    depth: v.number(),
    letter: v.string(),
    name: v.string(),
    nameLower: v.string(),
    sortKey: v.string(),
    createdBy: v.id('users'),
  })
    .index('by_section_parent_letter_sortKey', ['section', 'parentId', 'letter', 'sortKey'])
    .index('by_parent_sortKey', ['parentId', 'sortKey'])
    .index('by_section_parent_nameLower', ['section', 'parentId', 'nameLower'])
    .index('by_createdBy', ['createdBy']),
  indexNodeItems: defineTable({
    nodeId: v.id('indexNodes'),
    title: v.string(),
    link: v.string(),
    coverUrl: v.optional(v.string()),
    coverPublicId: v.optional(v.string()),
    createdBy: v.id('users'),
  })
    .index('by_node', ['nodeId'])
    .index('by_createdBy', ['createdBy']),
  linkStackTabs: defineTable({
    userId: v.id('users'),
    name: v.string(),
  })
    .index('by_user', ['userId'])
    .index('by_user_name', ['userId', 'name']),
  linkStackLinks: defineTable({
    userId: v.id('users'),
    tabId: v.id('linkStackTabs'),
    url: v.string(),
    title: v.optional(v.string()),
  })
    .index('by_tab', ['tabId'])
    .index('by_tab_url', ['tabId', 'url']),
  dashboardSettings: defineTable({
    userId: v.id('users'),
    timeZoneCities: v.optional(v.array(cityValidator)),
    calendarCity: v.optional(cityValidator),
  }).index('by_user', ['userId']),
  goals: defineTable({
    userId: v.id('users'),
    text: v.string(),
    completedAt: v.optional(v.number()),
  }).index('by_user', ['userId']),
  carouselImages: defineTable({
    section: indexSectionValidator,
    storageId: v.id('_storage'),
    createdBy: v.id('users'),
  }).index('by_section', ['section']),
  // Monza articles (RFC 009). Payload articles keep living in Mongo; /articles/[slug] reads
  // Convex first, then Payload. Slugs are unique across both sources.
  articles: defineTable({
    title: v.string(),
    titleLower: v.string(),
    letter: v.string(), // first letter of the title, A–Z or '#', for the Scope index
    slug: v.string(),
    authorId: v.id('users'),
    status: contentStatusValidator,
    hero: v.optional(cloudinaryImageValidator),
    authors: v.array(articleAuthorValidator),
    sources: v.array(articleSourceValidator),
    sidebarLinks: v.array(articleSidebarLinkValidator),
    updatedAt: v.number(),
    publishedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
  })
    .index('by_slug', ['slug'])
    .index('by_author', ['authorId', 'updatedAt'])
    .index('by_status_updated', ['status', 'deletedAt', 'updatedAt'])
    .index('by_status_letter', ['status', 'deletedAt', 'letter', 'titleLower'])
    .index('by_status_published', ['status', 'deletedAt', 'publishedAt'])
    .searchIndex('search_title', { searchField: 'title', filterFields: ['status', 'deletedAt'] }),
  articleSections: defineTable({
    articleId: v.id('articles'),
    key: v.string(), // stable id used for anchors (TBL, table of contents, sidebar shortcuts)
    order: v.number(),
    label: v.string(),
    type: articleSectionTypeValidator,
    content: v.optional(v.any()), // Lexical JSON in Payload's format, sanitized on save
    images: v.optional(v.array(cloudinaryImageValidator)),
    containerKind: v.optional(containerItemKindValidator),
    items: v.optional(v.array(containerItemValidator)),
  }).index('by_article_order', ['articleId', 'order']),
  // Monza books (RFC 011), written in Monza Studios. Payload books keep living in Mongo.
  books: defineTable({
    title: v.string(),
    titleLower: v.string(),
    authorId: v.id('users'),
    authorName: v.string(),
    authorImage: v.optional(cloudinaryImageValidator),
    summary: v.optional(v.string()),
    information: v.optional(v.string()), // free text shown in "I"; future Mistral context
    meta: v.optional(bookMetaValidator),
    cover: v.optional(cloudinaryImageValidator),
    shop: v.optional(bookShopValidator),
    status: contentStatusValidator,
    updatedAt: v.number(),
    publishedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
  })
    .index('by_author', ['authorId', 'updatedAt'])
    .index('by_status_updated', ['status', 'deletedAt', 'updatedAt'])
    .searchIndex('search_title', { searchField: 'title', filterFields: ['status', 'deletedAt'] }),
  bookPages: defineTable({
    bookId: v.id('books'),
    key: v.string(),
    order: v.number(), // page number = position + 1
    chapterTitle: v.optional(v.string()), // starts a chapter and becomes an anchor
    content: v.optional(v.any()), // Lexical JSON (Payload shape), sanitized on save
    image: v.optional(cloudinaryImageValidator),
    caption: v.optional(v.string()),
  }).index('by_book_order', ['bookId', 'order']),
  // Badges (2026-12 week 1): editor-curated boxes of link tiles on the section pages (IMG,
  // LIT, Sound, Art, Travel, H&W). They replace the A–Z index there; Scope keeps the index.
  badges: defineTable({
    section: indexSectionValidator,
    title: v.string(),
    order: v.number(),
    createdBy: v.id('users'),
    updatedAt: v.number(),
  }).index('by_section_order', ['section', 'order']),
  badgeItems: defineTable({
    badgeId: v.id('badges'),
    title: v.string(),
    href: v.string(),
    coverUrl: v.optional(v.string()),
    coverPublicId: v.optional(v.string()),
    order: v.number(),
    createdBy: v.id('users'),
  }).index('by_badge_order', ['badgeId', 'order']),
  // Music albums (RFC 016), created in Manza Studios like books.
  albums: defineTable({
    title: v.string(),
    titleLower: v.string(),
    authorId: v.id('users'),
    artistName: v.string(),
    cover: v.optional(cloudinaryImageValidator), // album card
    popupCover: v.optional(cloudinaryImageValidator), // image on top of the album pop-up
    information: v.optional(v.string()), // "RI" (readers information); future Mistral context
    meta: v.optional(albumMetaValidator),
    shop: v.optional(bookShopValidator),
    status: contentStatusValidator,
    updatedAt: v.number(),
    publishedAt: v.optional(v.number()),
    deletedAt: v.optional(v.number()),
  })
    .index('by_author', ['authorId', 'updatedAt'])
    .index('by_status_updated', ['status', 'deletedAt', 'updatedAt'])
    .searchIndex('search_title', { searchField: 'title', filterFields: ['status', 'deletedAt'] }),
  albumTracks: defineTable({
    albumId: v.id('albums'),
    key: v.string(),
    order: v.number(),
    title: v.string(),
    audio: v.optional(cloudinaryAudioValidator),
  }).index('by_album_order', ['albumId', 'order']),
  // "My music" in Filo: songs a user saved (D) or whole albums (DL), by reference.
  savedTracks: defineTable({
    userId: v.id('users'),
    albumId: v.id('albums'),
    trackKey: v.string(),
    savedAt: v.number(),
  })
    .index('by_user_savedAt', ['userId', 'savedAt'])
    .index('by_user_album_track', ['userId', 'albumId', 'trackKey']),
})
