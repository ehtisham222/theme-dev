document.addEventListener('DOMContentLoaded', function() {
// Get the menu drawer element
const menuDrawer = document.querySelector('.mobile-menu-drawer');

// Add event listener for hamburger icon click
document.querySelector('.icon-hamburger').addEventListener('click', function() {
    menuDrawer.classList.add('menu-open');
    document.body.classList.add('overflow-hidden');
});

// Add event listener for close icon click
document.querySelector('.mobile-menu-close .icon-close').addEventListener('click', function() {
    menuDrawer.classList.remove('menu-open');
    document.body.classList.remove('overflow-hidden');
});

// Add event listeners for submenu items
const submenuItems = document.querySelectorAll('.menu--item-with-submenu');

submenuItems.forEach(function(item) {
    // Add click listener to the summary element specifically
    const summaryElement = item.querySelector('summary');
    if (summaryElement) {
        summaryElement.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            console.log('Opening submenu for:', item);
            
            // Add 'submenu-open' class to the parent ul element (menu-drawer__menu)
            const parentMenu = item.closest('ul.menu-drawer__menu');
            if (parentMenu) {
                parentMenu.classList.add('submenu-open');
                console.log('Added submenu-open to:', parentMenu);
            }
            
            // Add 'menu-opening' class to the child 'details' element
            const detailsElement = item.querySelector('details');
            if (detailsElement) {
                detailsElement.classList.add('menu-opening');
                detailsElement.setAttribute('open', '');
                console.log('Added menu-opening to:', detailsElement);
            }
        });
    }
});

// Add event listeners for submenu close buttons
const closeButtons = document.querySelectorAll('.menu-drawer__close-button');

closeButtons.forEach(function(button) {
    button.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Closing submenu, button clicked:', this);
        
        // Find the closest ul with submenu-open class and remove it
        const parentMenu = this.closest('ul.menu-drawer__menu');
        if (parentMenu) {
            parentMenu.classList.remove('submenu-open');
            console.log('Removed submenu-open from:', parentMenu);
        }
        
        // Find the details element and remove menu-opening class and open attribute
        const detailsElement = this.closest('details');
        if (detailsElement) {
            detailsElement.classList.remove('menu-opening');
            detailsElement.removeAttribute('open');
            console.log('Removed menu-opening from:', detailsElement);
            
            // Force close the details element
            setTimeout(() => {
                detailsElement.open = false;
            }, 10);
        }
    });
});
});