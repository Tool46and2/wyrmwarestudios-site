"use strict";
/*
    Project: GreenFlare Escape From Tarkov Companion App Landing Page
    File: main.js
    Author: Jonathan Alvarez
    Date: December 2026
    Description: scripting for GreenFlare site: tabs, carousel, themes, contact form (Web3Forms), protected email link and FAQ accordion.
*/

$(function (){
    //turns features tab list into jquery UI tabs
    $("#feature-tabs").tabs();

    //turns screens list into a slick carousel
    $(".screen-carousel").slick({
        slidesToShow: 3,
        centerMode: true,
        centerPadding: "0px",
        dots: true,
        arrows: true,
        infinite: true,
        speed: 400,
        //one slide at a time on phones (matches the 760px mobile breakpoint in styles.css)
        responsive: [
            {
                breakpoint: 760,
                settings: {
                    slidesToShow: 1
                }
            }
        ]
    });

    //themes: load theme cards from local JSON file with AJAX
    const themesPerPage = 3;
    let allThemes = [];
    let shownCount = 0;

    //builds theme card
    function addThemeCard(theme){
        const $card = $("<article>", {"class": "theme-card"});

        $("<img>", {
            src: theme.image,
            alt: theme.alt
        }).attr({width: 400, height:220 }).appendTo($card);

        const $body = $("<div>", {"class": "theme-card-body"}).appendTo($card);
        $("<h3>").text(theme.name).appendTo($body);
        $("<span>", {"class": "theme-tag"}).text(theme.style).appendTo($body);
        $("<p>").text(theme.description).appendTo($body);

        $("#theme-list").append($card);
    }

    //shows more themes and updates count of themes shown out of 10
    function showMoreThemes(){
        const nextBatch = allThemes.slice(shownCount, shownCount + themesPerPage);

        nextBatch.forEach(addThemeCard);
        shownCount += nextBatch.length;

        $("#theme-count").text("Showing " + shownCount + " of " + allThemes.length);

        if (shownCount >= allThemes.length){
            $("#load-more").prop("hidden", true);
        }
    }

    //request themes.json
    $.getJSON("data/themes.json")
        .done(function (data){
            allThemes = data.themes;
            showMoreThemes();
        })
        .fail(function(){
            $("#theme-error").prop("hidden", false);
            $("#load-more").prop("hidden", true);
        });
    
    $("#load-more").on("click", showMoreThemes);

    //Contact section: protected email link
    //builds the address from data attributes so it never appears in the HTML source
    $(".email-link").each(function (){
        const address = $(this).data("user") + "@" + $(this).data("domain");
        $(this).attr("href", "mailto:" + address).text(address);
    });

    //Contact section: send form to Web3Forms with ajax (no page redirect)
    const formMessages = {
        sending: "Sending...",
        success: "Message received. Thanks for the intel.",
        error: "Something went wrong. Please try again, or email us directly below."
    };

    //shows a success or error message in the status area
    function showFormStatus(message, state){
        $("#form-status")
            .removeClass("is-success is-error")
            .addClass(state)
            .text(message);
    }

    //hCaptcha tokens only work once, so reset the widget after every attempt
    function resetCaptcha(){
        if (window.hcaptcha && typeof window.hcaptcha.reset === "function"){
            try {
                window.hcaptcha.reset();
            } catch (err) {
                //widget not rendered (e.g. blocked by an extension), nothing to reset
            }
        }
    }

    //runs only after the browser's required-field checks pass
    $("#contact-form").on("submit", function (event){
        event.preventDefault();

        const $form = $(this);
        const $button = $form.find("button[type='submit']");
        const buttonText = $button.text();

        //honeypot: people never see this box, so if it's checked it's a bot
        if ($form.find("input[name='botcheck']").is(":checked")){
            return;
        }

        //turn the form fields into a plain object for JSON
        const formData = {};
        $.each($form.serializeArray(), function (i, field){
            formData[field.name] = field.value;
        });

        //sending state
        $button.prop("disabled", true).text(formMessages.sending);
        showFormStatus("", "");

        $.ajax({
            url: $form.attr("action"),
            method: "POST",
            contentType: "application/json",
            dataType: "json",
            data: JSON.stringify(formData)
        })
            .done(function (response){
                if (response.success){
                    showFormStatus(formMessages.success, "is-success");
                    $form[0].reset();
                } else {
                    showFormStatus(formMessages.error, "is-error");
                }
            })
            .fail(function (){
                //keep what the user typed so they can try again
                showFormStatus(formMessages.error, "is-error");
            })
            .always(function (){
                $button.prop("disabled", false).text(buttonText);
                resetCaptcha();
            });
    });

    //turns FAQs question list into jQuery UI accordion
    $("#faq-list").accordion({
        heightStyle: "content",
        collapsible: true,
        icons: false
    });
});