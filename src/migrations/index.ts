import * as migration_20261008_211615_initial from './20261008_211615_initial';
import * as migration_20261015_105311_step3_roles from './20261015_105311_step3_roles';
import * as migration_20261018_173528_e2e_drafts from './20261018_173528_e2e_drafts';
import * as migration_20261120_054654_rate_limits from './20261120_054654_rate_limits';
import * as migration_20261120_065543_audit_log from './20261120_065543_audit_log';
import * as migration_20261120_082750_two_factor from './20261120_082750_two_factor';
import * as migration_20261120_210425_media_object_key from './20261120_210425_media_object_key';
import * as migration_20261123_152211_step4_foundation from './20261123_152211_step4_foundation';
import * as migration_20261123_175317_step4_documents from './20261123_175317_step4_documents';
import * as migration_20261123_192134_step4_news_events from './20261123_192134_step4_news_events';
import * as migration_20261123_201543_step4_pages_settings from './20261123_201543_step4_pages_settings';
import * as migration_20261124_081246_step4_links_payments from './20261124_081246_step4_links_payments';
import * as migration_20261124_103335_step4_notice_issued_under from './20261124_103335_step4_notice_issued_under';
import * as migration_20261124_103350_notice_meeting_flyers from './20261124_103350_notice_meeting_flyers';
import * as migration_20261124_103351_hero_first_slide_only from './20261124_103351_hero_first_slide_only';
import * as migration_20261124_103352_search_index from './20261124_103352_search_index';
import * as migration_20261124_103353_document_file_text from './20261124_103353_document_file_text';
import * as migration_20261124_103354_homepage_redesign_fields from './20261124_103354_homepage_redesign_fields';
import * as migration_20261124_103355_media_show_whole from './20261124_103355_media_show_whole';
import * as migration_20261124_103356_photo_categories from './20261124_103356_photo_categories';
import * as migration_20261124_103357_hero_slide_longer from './20261124_103357_hero_slide_longer';
import * as migration_20261124_103400_real_content from './20261124_103400_real_content';
import * as migration_20261125_090000_repair_content_photos from './20261125_090000_repair_content_photos';
import * as migration_20261125_135837_step5_about_global from './20261125_135837_step5_about_global';
import * as migration_20261125_135900_about_content from './20261125_135900_about_content';
import * as migration_20261126_182624_step5_pages_last_updated from './20261126_182624_step5_pages_last_updated';
import * as migration_20261126_182700_legal_pages from './20261126_182700_legal_pages';
import * as migration_20261127_120000_consumer_complaint from './20261127_120000_consumer_complaint';
import * as migration_20261128_154308_step6_document_pages from './20261128_154308_step6_document_pages';
import * as migration_20261128_154350_step6_form_fields from './20261128_154350_step6_form_fields';
import * as migration_20261128_154400_documents from './20261128_154400_documents';
import * as migration_20261128_222100_registration_forms from './20261128_222100_registration_forms';
import * as migration_20261207_085114_step7_tariffs from './20261207_085114_step7_tariffs';
import * as migration_20261207_112431_step8_licencee_fields_out from './20261207_112431_step8_licencee_fields_out';
import * as migration_20261207_112512_step8_licencee_records from './20261207_112512_step8_licencee_records';
import * as migration_20261207_112550_step8_licence_category_details from './20261207_112550_step8_licence_category_details';
import * as migration_20261207_112600_registered_operators from './20261207_112600_registered_operators';
import * as migration_20261207_205800_registration_category_details from './20261207_205800_registration_category_details';
import * as migration_20261208_085100_stakeholder_meeting from './20261208_085100_stakeholder_meeting';
import * as migration_20261208_085200_consultation_dates from './20261208_085200_consultation_dates';
import * as migration_20261208_110000_meeting_latest_update from './20261208_110000_meeting_latest_update';
import * as migration_20261208_110100_hold_meeting_slide from './20261208_110100_hold_meeting_slide';
import * as migration_20261209_085200_queue_search_rebuild from './20261209_085200_queue_search_rebuild';
import * as migration_20261209_160000_queue_file_text from './20261209_160000_queue_file_text';
import * as migration_20261211_201200_hero_highlight from './20261211_201200_hero_highlight';
import * as migration_20261212_010000_flyers_show_whole from './20261212_010000_flyers_show_whole';
import * as migration_20261217_090000_meeting_held from './20261217_090000_meeting_held';
import * as migration_20261217_120000_hero_slide_links from './20261217_120000_hero_slide_links';
import * as migration_20261226_142350_constraint_names from './20261226_142350_constraint_names';

export const migrations = [
  {
    up: migration_20261008_211615_initial.up,
    down: migration_20261008_211615_initial.down,
    name: '20261008_211615_initial',
  },
  {
    up: migration_20261015_105311_step3_roles.up,
    down: migration_20261015_105311_step3_roles.down,
    name: '20261015_105311_step3_roles',
  },
  {
    up: migration_20261018_173528_e2e_drafts.up,
    down: migration_20261018_173528_e2e_drafts.down,
    name: '20261018_173528_e2e_drafts',
  },
  {
    up: migration_20261120_054654_rate_limits.up,
    down: migration_20261120_054654_rate_limits.down,
    name: '20261120_054654_rate_limits',
  },
  {
    up: migration_20261120_065543_audit_log.up,
    down: migration_20261120_065543_audit_log.down,
    name: '20261120_065543_audit_log',
  },
  {
    up: migration_20261120_082750_two_factor.up,
    down: migration_20261120_082750_two_factor.down,
    name: '20261120_082750_two_factor',
  },
  {
    up: migration_20261120_210425_media_object_key.up,
    down: migration_20261120_210425_media_object_key.down,
    name: '20261120_210425_media_object_key',
  },
  {
    up: migration_20261123_152211_step4_foundation.up,
    down: migration_20261123_152211_step4_foundation.down,
    name: '20261123_152211_step4_foundation',
  },
  {
    up: migration_20261123_175317_step4_documents.up,
    down: migration_20261123_175317_step4_documents.down,
    name: '20261123_175317_step4_documents',
  },
  {
    up: migration_20261123_192134_step4_news_events.up,
    down: migration_20261123_192134_step4_news_events.down,
    name: '20261123_192134_step4_news_events',
  },
  {
    up: migration_20261123_201543_step4_pages_settings.up,
    down: migration_20261123_201543_step4_pages_settings.down,
    name: '20261123_201543_step4_pages_settings',
  },
  {
    up: migration_20261124_081246_step4_links_payments.up,
    down: migration_20261124_081246_step4_links_payments.down,
    name: '20261124_081246_step4_links_payments',
  },
  {
    up: migration_20261124_103335_step4_notice_issued_under.up,
    down: migration_20261124_103335_step4_notice_issued_under.down,
    name: '20261124_103335_step4_notice_issued_under',
  },
  {
    up: migration_20261124_103350_notice_meeting_flyers.up,
    down: migration_20261124_103350_notice_meeting_flyers.down,
    name: '20261124_103350_notice_meeting_flyers',
  },
  {
    up: migration_20261124_103351_hero_first_slide_only.up,
    down: migration_20261124_103351_hero_first_slide_only.down,
    name: '20261124_103351_hero_first_slide_only',
  },
  {
    up: migration_20261124_103352_search_index.up,
    down: migration_20261124_103352_search_index.down,
    name: '20261124_103352_search_index',
  },
  {
    up: migration_20261124_103353_document_file_text.up,
    down: migration_20261124_103353_document_file_text.down,
    name: '20261124_103353_document_file_text',
  },
  {
    up: migration_20261124_103354_homepage_redesign_fields.up,
    down: migration_20261124_103354_homepage_redesign_fields.down,
    name: '20261124_103354_homepage_redesign_fields',
  },
  {
    up: migration_20261124_103355_media_show_whole.up,
    down: migration_20261124_103355_media_show_whole.down,
    name: '20261124_103355_media_show_whole',
  },
  {
    up: migration_20261124_103356_photo_categories.up,
    down: migration_20261124_103356_photo_categories.down,
    name: '20261124_103356_photo_categories',
  },
  {
    up: migration_20261124_103357_hero_slide_longer.up,
    down: migration_20261124_103357_hero_slide_longer.down,
    name: '20261124_103357_hero_slide_longer',
  },
  {
    up: migration_20261124_103400_real_content.up,
    down: migration_20261124_103400_real_content.down,
    name: '20261124_103400_real_content',
  },
  {
    up: migration_20261125_090000_repair_content_photos.up,
    down: migration_20261125_090000_repair_content_photos.down,
    name: '20261125_090000_repair_content_photos',
  },
  {
    up: migration_20261125_135837_step5_about_global.up,
    down: migration_20261125_135837_step5_about_global.down,
    name: '20261125_135837_step5_about_global',
  },
  {
    up: migration_20261125_135900_about_content.up,
    down: migration_20261125_135900_about_content.down,
    name: '20261125_135900_about_content',
  },
  {
    up: migration_20261126_182624_step5_pages_last_updated.up,
    down: migration_20261126_182624_step5_pages_last_updated.down,
    name: '20261126_182624_step5_pages_last_updated',
  },
  {
    up: migration_20261126_182700_legal_pages.up,
    down: migration_20261126_182700_legal_pages.down,
    name: '20261126_182700_legal_pages',
  },
  {
    up: migration_20261127_120000_consumer_complaint.up,
    down: migration_20261127_120000_consumer_complaint.down,
    name: '20261127_120000_consumer_complaint',
  },
  {
    up: migration_20261128_154308_step6_document_pages.up,
    down: migration_20261128_154308_step6_document_pages.down,
    name: '20261128_154308_step6_document_pages',
  },
  {
    up: migration_20261128_154350_step6_form_fields.up,
    down: migration_20261128_154350_step6_form_fields.down,
    name: '20261128_154350_step6_form_fields',
  },
  {
    up: migration_20261128_154400_documents.up,
    down: migration_20261128_154400_documents.down,
    name: '20261128_154400_documents',
  },
  {
    up: migration_20261128_222100_registration_forms.up,
    down: migration_20261128_222100_registration_forms.down,
    name: '20261128_222100_registration_forms',
  },
  {
    up: migration_20261207_085114_step7_tariffs.up,
    down: migration_20261207_085114_step7_tariffs.down,
    name: '20261207_085114_step7_tariffs',
  },
  {
    up: migration_20261207_112431_step8_licencee_fields_out.up,
    down: migration_20261207_112431_step8_licencee_fields_out.down,
    name: '20261207_112431_step8_licencee_fields_out',
  },
  {
    up: migration_20261207_112512_step8_licencee_records.up,
    down: migration_20261207_112512_step8_licencee_records.down,
    name: '20261207_112512_step8_licencee_records',
  },
  {
    up: migration_20261207_112550_step8_licence_category_details.up,
    down: migration_20261207_112550_step8_licence_category_details.down,
    name: '20261207_112550_step8_licence_category_details',
  },
  {
    up: migration_20261207_112600_registered_operators.up,
    down: migration_20261207_112600_registered_operators.down,
    name: '20261207_112600_registered_operators',
  },
  {
    up: migration_20261207_205800_registration_category_details.up,
    down: migration_20261207_205800_registration_category_details.down,
    name: '20261207_205800_registration_category_details',
  },
  {
    up: migration_20261208_085100_stakeholder_meeting.up,
    down: migration_20261208_085100_stakeholder_meeting.down,
    name: '20261208_085100_stakeholder_meeting',
  },
  {
    up: migration_20261208_085200_consultation_dates.up,
    down: migration_20261208_085200_consultation_dates.down,
    name: '20261208_085200_consultation_dates',
  },
  {
    up: migration_20261208_110000_meeting_latest_update.up,
    down: migration_20261208_110000_meeting_latest_update.down,
    name: '20261208_110000_meeting_latest_update',
  },
  {
    up: migration_20261208_110100_hold_meeting_slide.up,
    down: migration_20261208_110100_hold_meeting_slide.down,
    name: '20261208_110100_hold_meeting_slide',
  },
  {
    up: migration_20261209_085200_queue_search_rebuild.up,
    down: migration_20261209_085200_queue_search_rebuild.down,
    name: '20261209_085200_queue_search_rebuild',
  },
  {
    up: migration_20261209_160000_queue_file_text.up,
    down: migration_20261209_160000_queue_file_text.down,
    name: '20261209_160000_queue_file_text',
  },
  {
    up: migration_20261211_201200_hero_highlight.up,
    down: migration_20261211_201200_hero_highlight.down,
    name: '20261211_201200_hero_highlight',
  },
  {
    up: migration_20261212_010000_flyers_show_whole.up,
    down: migration_20261212_010000_flyers_show_whole.down,
    name: '20261212_010000_flyers_show_whole',
  },
  {
    up: migration_20261217_090000_meeting_held.up,
    down: migration_20261217_090000_meeting_held.down,
    name: '20261217_090000_meeting_held',
  },
  {
    up: migration_20261217_120000_hero_slide_links.up,
    down: migration_20261217_120000_hero_slide_links.down,
    name: '20261217_120000_hero_slide_links',
  },
  {
    up: migration_20261226_142350_constraint_names.up,
    down: migration_20261226_142350_constraint_names.down,
    name: '20261226_142350_constraint_names',
  },
];
