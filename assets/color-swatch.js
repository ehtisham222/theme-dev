if(!customElements.get('color-swatch')){
    customElements.define(
        'color-swatch',
        class ColorSwatch extends HTMLElement {
            constructor() {
                super();
            }
            connectedCallback() {
                this.addEventListener('click', this.handleClick)
            }
            handleClick() {
                const parent = this.closest('li');
                const variantUrl = this.dataset.variantUrl;
                const imageUrl   = this.dataset.variantMedia;
                const card = this.closest('.grid__item.slider__slide');
                parent.querySelectorAll('color-swatch.active').forEach(el => {
                    el.classList.remove('active');
                });
                this.classList.add('active');
                parent.querySelector('.card__heading[id^="title-template--"] a')?.setAttribute('href',variantUrl);
                imageUrl ? parent.querySelector('.card__media .media img')?.setAttribute('srcset', imageUrl) : "";
            }
            disconnectedCallback() {
            }
        }
    )
}