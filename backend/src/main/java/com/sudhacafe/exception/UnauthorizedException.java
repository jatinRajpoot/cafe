package com.sudhacafe.exception;

/**
 * Thrown when an admin endpoint is accessed without a valid admin session token.
 */
public class UnauthorizedException extends RuntimeException {
    public UnauthorizedException(String message) {
        super(message);
    }
}
