package com.sudhacafe.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Serves the static frontend folder directly from Spring Boot on port 8080,
 * so both frontend and backend run with a single command.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String frontendLocation = resolveFrontendLocation();
        registry.addResourceHandler("/**")
                .addResourceLocations(frontendLocation, "classpath:/static/")
                .setCachePeriod(0);
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addViewController("/").setViewName("forward:/index.html");
        registry.addViewController("/admin").setViewName("forward:/admin.html");
    }

    private String resolveFrontendLocation() {
        Path[] candidates = new Path[] {
                Paths.get("frontend").toAbsolutePath().normalize(),
                Paths.get("..", "frontend").toAbsolutePath().normalize()
        };
        for (Path candidate : candidates) {
            if (Files.isDirectory(candidate) && Files.exists(candidate.resolve("index.html"))) {
                String uri = candidate.toUri().toString();
                return uri.endsWith("/") ? uri : uri + "/";
            }
        }
        return "file:./frontend/";
    }
}
