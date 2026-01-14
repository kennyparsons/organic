import { ReactRenderer } from '@tiptap/react';
import tippy from 'tippy.js';
import MentionList from './MentionList';

export default function suggestion(people: any[]) {
  return {
    items: ({ query }: { query: string }) => {
      console.log('Mentions query:', query);
      return people
        .filter((person) => person.name.toLowerCase().startsWith(query.toLowerCase()))
        .slice(0, 5);
    },

    render: () => {
      let component: ReactRenderer;
      let popup: any;

      return {
        onStart: (props: any) => {
          component = new ReactRenderer(MentionList, {
            props,
            editor: props.editor,
          });

          if (!props.clientRect) {
            return;
          }

          console.log('Mention suggestion started');
          popup = tippy(document.body, {
            getReferenceClientRect: props.clientRect,
            appendTo: () => document.body,
            content: component.element,
            showOnCreate: true,
            interactive: true,
            trigger: 'manual',
            placement: 'bottom-start',
          });
        },

        onUpdate(props: any) {
          component.updateProps(props);

          if (!props.clientRect) {
            return;
          }

          if (Array.isArray(popup)) {
            popup[0].setProps({
              getReferenceClientRect: props.clientRect,
            });
          } else if (popup) {
            popup.setProps({
              getReferenceClientRect: props.clientRect,
            });
          }
        },

        onKeyDown(props: any) {
          if (props.event.key === 'Escape') {
            if (Array.isArray(popup)) {
              popup[0].hide();
            } else if (popup) {
              popup.hide();
            }
            return true;
          }

          return (component.ref as any)?.onKeyDown(props);
        },

        onExit() {
          if (Array.isArray(popup)) {
            popup[0].destroy();
          } else if (popup) {
            popup.destroy();
          }
          component.destroy();
        },
      };
    },
  };
}
