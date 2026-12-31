import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement, nothing} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';

import {styles} from './tags-list.css.js';
import Tag from '../tag/tag';

/**
 * Displays a list of tags.
 *
 * @slot - Content after the tags
 * @fires tag-click - A tag was clicked; `detail` is `{tag, event}`
 * @fires tag-remove - The remove button of a tag was clicked; `detail` is `{tag, event}`
 */
export default class TagsList extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-tag': Tag,
  };

  static properties = {
    tags: {type: Array, attribute: false},

    /** Renders each tag instead of <ring-tag> */
    customTagComponent: {type: Function, attribute: false},
    isEmptyAllowed: {type: Boolean, attribute: false},
    disabled: {type: Boolean, reflect: true},
    activeIndex: {type: Number, attribute: 'active-index', useDefault: true},
    tagClassName: {type: String, attribute: 'tag-class-name', useDefault: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.tags = [];
    this.isEmptyAllowed = true;
    this.disabled = false;
    this.tagClassName = '';
    this.activeIndex = -1;
  }

  render() {
    const tagsList = this.tags.map((tag, index) => {
      if (this.customTagComponent) {
        return this.customTagComponent({
          ...tag,
          readOnly: this.disabled || tag.readOnly || !this.isEmptyAllowed && this.tags.length === 1,
          disabled: this.disabled || tag.disabled,
          focused: this.activeIndex === index,
          className: this.tagClassName,
          // The element that gets these listeners must carry data-index
          index,
          onClick: this.handleTagClick,
          onRemove: this.handleTagRemove,
        });
      }
      return html`<ring-tag
        class=${this.tagClassName || nothing}
        is-removable
        ?is-read-only=${this.disabled || tag.readOnly || !this.isEmptyAllowed && this.tags.length === 1}
        ?disabled=${this.disabled || tag.disabled}
        ?is-focused=${this.activeIndex === index}
        ?has-outline=${tag.outline}
        .rgTagIcon=${tag.rgTagIcon || ''}
        .rgTagTitle=${tag.rgTagTitle || ''}
        .icon=${tag.icon || ''}
        .avatar=${tag.avatar || ''}
        .textColor=${tag.textColor || ''}
        .backgroundColor=${tag.backgroundColor || ''}
        tag-type=${ifDefined(tag.tagType)}
        .isInteractive=${!!tag.interactive || typeof tag.interactive === 'boolean'
          ? tag.interactive
          : true}
        data-index=${index}
        @click=${this.handleTagClick}
        @remove=${this.handleTagRemove}
      >${tag.label}</ring-tag>`;
    });
    return html`${tagsList}<slot></slot>`;
  }

  handleTagClick(event) {
    this.dispatchTag('tag-click', event);
  }

  handleTagRemove(event) {
    this.dispatchTag('tag-remove', event);
  }

  dispatchTag(type, event) {
    this.dispatchEvent(new CustomEvent(type, {detail: {tag: this.tags[event.currentTarget.dataset.index], event}, bubbles: true, composed: true}));
  }
}
